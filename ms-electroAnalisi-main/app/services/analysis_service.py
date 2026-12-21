from io import BytesIO
from typing import Iterable

import pandas as pd
from google import genai
from google.genai import types

from app.core.config import get_settings
from app.core.logging import get_logger


class ElectricalAnalysisService:
    def __init__(self, api_key: str | None = None, model: str | None = None):
        settings = get_settings()
        self.logger = get_logger(__name__)

        resolved_api_key = api_key or settings.gemini_api_key
        if not resolved_api_key:
            raise ValueError("GEMINI_API_KEY no está configurada en el entorno.")

        self.client = genai.Client(
            api_key=resolved_api_key,
            http_options=types.HttpOptions(timeout=30_000),
        )
        self.model = model or settings.gemini_model

    def load_xl_data(
        self,
        excel_content: bytes,
        columnas_deseadas: Iterable[str] | None = None,
        excel_filename: str | None = None,
    ) -> str:
        if not excel_content:
            raise ValueError("El archivo Excel es obligatorio en la solicitud HTTP.")

        try:
            excel_source = BytesIO(excel_content)
            if columnas_deseadas:
                dataframe = pd.read_excel(excel_source, usecols=list(columnas_deseadas))
            else:
                dataframe = pd.read_excel(excel_source)
            return dataframe.to_csv(index=False)
        except ValueError as exc:
            source_name = excel_filename or "archivo_subido"
            raise ValueError(
                f"El archivo Excel '{source_name}' es inválido o no tiene formato compatible."
            ) from exc

    def _ask_model(self, prompt: str, system_instruction: str | None = None) -> str:
        try:
            config = (
                types.GenerateContentConfig(system_instruction=system_instruction)
                if system_instruction
                else None
            )
            response = self.client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=config,
            )
            return (response.text or "").strip()
        except Exception as exc:  # noqa: BLE001
            self.logger.exception("Error calling Gemini model")
            raise RuntimeError("No se pudo completar la solicitud al modelo.") from exc

    def chat_with_llm(
        self,
        user_query: str,
        excel_content: bytes,
        excel_filename: str | None = None,
    ) -> str:
        excel_data = self.load_xl_data(
            excel_content=excel_content,
            excel_filename=excel_filename,
        )

        system_instruction = (
            "Eres un experto analista de datos de consumo eléctrico. "
            "Responde únicamente en base a los registros proporcionados, de forma clara y directa. "
            "Si la información no está presente en los datos, indícalo."
        )
        prompt = (
            f"--- INICIO DE DATOS DE EXCEL ---\n{excel_data}\n--- FIN DE DATOS DE EXCEL ---\n\n"
            f"--- PREGUNTA ---\n{user_query}"
        )
        return self._ask_model(prompt, system_instruction=system_instruction)

    def cuentas_sospechosas(
        self,
        excel_content: bytes,
        excel_filename: str | None = None,
    ) -> str:
        columnas_deseadas = [
            "CUENTA", "I1 (A)", "I2 (A)", "I3 (A)",
            "V1 (V)", "V2 (V)", "V3 (V)", "KWH MES",
        ]
        excel_data = self.load_xl_data(
            columnas_deseadas=columnas_deseadas,
            excel_content=excel_content,
            excel_filename=excel_filename,
        )

        system_instruction = (
            "Eres un analista experto en energía eléctrica. "
            "Detecta anomalías de consumo eléctrico y devuelve una lista de cuentas sospechosas "
            "con sus métricas calculadas y una breve justificación técnica."
        )
        prompt = f"Analiza los siguientes datos de mediciones eléctricas:\n\n{excel_data}"
        return self._ask_model(prompt, system_instruction=system_instruction)

    def desequilibrios_de_fase(
        self,
        excel_content: bytes,
        excel_filename: str | None = None,
    ) -> str:
        columnas_deseadas = ["CUENTA", "I1 (A)", "I2 (A)", "I3 (A)", "V1 (V)", "V2 (V)", "V3 (V)"]
        excel_data = self.load_xl_data(
            columnas_deseadas=columnas_deseadas,
            excel_content=excel_content,
            excel_filename=excel_filename,
        )

        prompt = f"""
Realiza un análisis de 'Desequilibrio severo' por cuenta sobre los siguientes datos:
Criterios:
- Corrientes (I): desequilibrio si alguna corriente se desvía más de un 25% del promedio de las 3.
- Tensiones (V): desequilibrio si alguna tensión se desvía más de un 25% del promedio de las 3.

Responde solamente con una tabla HTML de 2 columnas: "cuentas sospechosas" y "justificacion".
Datos:
{excel_data}
        """.strip()
        return self._ask_model(prompt)

    def html_table_formatting(self, html_table: str) -> str:
        prompt = (
            f"Limpia y da formato a la siguiente tabla HTML corrupta:\n{html_table}\n\n"
            "Devuelve solamente la tabla HTML, sin bloques de código Markdown ni comentarios."
        )
        return self._ask_model(prompt)