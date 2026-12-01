"""
Export Generators

Logic for generating CSV and Excel files from raw data.
"""

import csv
import io
import logging
from datetime import datetime
from typing import List, Dict, Any, Optional

logger = logging.getLogger(__name__)


class CSVGenerator:
    """Generate CSV files from data"""

    @staticmethod
    def generate(
        data: List[Dict[str, Any]],
        headers: List[str],
        metadata: Optional[Dict[str, Any]] = None,
    ) -> io.BytesIO:
        """
        Generate CSV content as a BytesIO stream.

        Args:
            data: List of dicts representing rows
            headers: List of header names (keys in dict)
            metadata: Optional metadata to include at the top (e.g., Export Date, Filters)
        """
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=headers, extrasaction="ignore")

        # 1. Write metadata if provided
        if metadata:
            for key, value in metadata.items():
                output.write(f"# {key}: {value}\n")
            output.write("\n")

        # 2. Write headers
        writer.writeheader()

        # 3. Write data
        writer.writerows(data)

        # 4. Convert to bytes for download
        return io.BytesIO(output.getvalue().encode("utf-8"))


class ExcelGenerator:
    """Generate Excel files from data (using xlsxwriter or openpyxl)"""

    @staticmethod
    def generate(
        data: List[Dict[str, Any]],
        headers: List[str],
        metadata: Optional[Dict[str, Any]] = None,
    ) -> io.BytesIO:
        """
        Generate Excel content as a BytesIO stream.

        Note: Requires xlsxwriter package.
        """
        try:
            import xlsxwriter
        except ImportError:
            logger.error("xlsxwriter not installed. Falling back to CSV.")
            return CSVGenerator.generate(data, headers, metadata)

        output = io.BytesIO()
        workbook = xlsxwriter.Workbook(output)
        worksheet = workbook.add_worksheet()

        # Formatting
        header_format = workbook.add_format(
            {"bold": True, "bg_color": "#D7E4BC", "border": 1}
        )
        date_format = workbook.add_format({"num_format": "yyyy-mm-dd hh:mm:ss"})

        row_idx = 0

        # 1. Write metadata
        if metadata:
            for key, value in metadata.items():
                worksheet.write(row_idx, 0, f"{key}: {value}")
                row_idx += 1
            row_idx += 1  # Add spacing

        # 2. Write headers
        for col_idx, header in enumerate(headers):
            worksheet.write(
                row_idx, col_idx, header.replace("_", " ").title(), header_format
            )

        row_idx += 1

        # 3. Write data
        for item in data:
            for col_idx, header in enumerate(headers):
                value = item.get(header)
                if isinstance(value, datetime):
                    worksheet.write_datetime(row_idx, col_idx, value, date_format)
                elif isinstance(value, (int, float)):
                    worksheet.write_number(row_idx, col_idx, value)
                else:
                    worksheet.write(
                        row_idx, col_idx, str(value) if value is not None else ""
                    )
            row_idx += 1

        workbook.close()
        output.seek(0)
        return output
