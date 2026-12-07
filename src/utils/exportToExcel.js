import ExcelJS from "exceljs";
import html2canvas from "html2canvas";

export const exportChartAndTableToExcel = async (chartElementId, data, columns, fileName) => {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet("Data");

  let currentRow = 1;

  // Render chart to image if provided
  if (chartElementId) {
    const chartElement = document.getElementById(chartElementId);
    if (chartElement) {
      try {
        const canvas = await html2canvas(chartElement, {
          backgroundColor: "#292c31",
          scale: 2,
        });
        const imgData = canvas.toDataURL("image/png");
        
        const imageId = workbook.addImage({
          base64: imgData,
          extension: "png",
        });
        
        // Add image to worksheet at top
        worksheet.addImage(imageId, {
          tl: { col: 0, row: 0 },
          ext: { width: canvas.width / 2, height: canvas.height / 2 },
        });

        // Skip rows based on image height (assuming standard row height of 15)
        currentRow = Math.ceil((canvas.height / 2) / 15) + 2;
      } catch (err) {
        console.error("Error generating chart image:", err);
      }
    }
  }

  // Add Table Headers
  const headerRow = worksheet.getRow(currentRow);
  columns.forEach((col, index) => {
    headerRow.getCell(index + 1).value = col.header;
    headerRow.getCell(index + 1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.getCell(index + 1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4a4b4d' }
    };
  });
  currentRow++;

  // Add Data
  data.forEach((row) => {
    const dataRow = worksheet.getRow(currentRow);
    columns.forEach((col, index) => {
      dataRow.getCell(index + 1).value = row[col.key];
    });
    currentRow++;
  });

  // Adjust column widths
  columns.forEach((col, index) => {
    worksheet.getColumn(index + 1).width = col.width || 15;
  });

  // Generate Excel File
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  
  // Trigger Download
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `${fileName}_${new Date().toISOString().split("T")[0]}.xlsx`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
