const PDFDocument = require("pdfkit");
const ExcelJS = require("exceljs");

// Date formatter

const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-LK", {
        timeZone: "Asia/Colombo",
        year: "numeric",
        month: "short",
        day: "numeric"
    });
};

// PDF generator

const generatePDF = (res, title, headers, rows) => {
    const doc = new PDFDocument({ margin: 40, size: "A4", layout: "landscape" });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachement; filename="${title}.pdf"`);
    doc.pipe(res);

    // Title block

    doc
        .fontSize(16)
        .font("Helvetica-Bold")
        .fillColor("#2C3E50")
        .text("Livestock Data Management System", { align: "center" });

    doc
        .fontSize(12)
        .font("Helvetica")
        .fillColor("#444444")
        .text(title, { align: "center" });
        
    doc
        .fontSize(8)
        .fillColor("#888888")
        .text(
            `Generated: ${new Date().toLocaleDateString("en-LK", { timeZone: "Asia/Colombo" })}`,
            { align: "center" }
        );

    doc.moveDown(0.5);

    doc
        .moveTo(40, doc.y)
        .lineTo(800, doc.y)
        .strokeColor("#2C3E50")
        .lineWidth(1)
        .stroke();

    doc.moveDown(0.5);

    // Column width

    const pageWidth = 800 - 80;
    const colWidth = pageWidth / headers.length;
    const startX = 40;
    let currentY = doc.y;

    // Header row

    doc
        .rect(startX, currentY, pageWidth, 20)
        .fill("#2C3E50");

    headers.forEach((header, i) => {
        doc
            .fillColor("#FFFFFF")
            .fontSize(8)
            .font("Helvetica-Bold")
            .text(
                header,
                startX + i * colWidth + 4,
                currentY + 5,
                { width: colWidth - 8, ellipsis: true }
            );
    });

    currentY += 22;

    // Data rows

    rows.forEach((row, rowIndex) => {
        // Page break

        if (currentY > 540) {
            doc.addPage({ layout: "landscape" });
            currentY = 40;

            // Repeat header on new page

            doc
                .rect(startX, currentY, pageWidth, 20)
                .fill("#2C3E50");

            headers.forEach((header, i) => {
                doc
                    .fillColor("#FFFFFF")
                    .fontSize(8)
                    .font("Helvetica-Bold")
                    .text(
                        header,
                        startX + i * colWidth + 4,
                        currentY + 5,
                        { width: colWidth - 8, ellipsis: true }
                    )
            });
        }

        currentY += 22;

        // Alternating row color

        const bgColor = rowIndex % 2 === 0 ? "#F7F9FC" : "#FFFFFF";

        doc
            .rect(startX, currentY, pageWidth, 18)
            .fill(bgColor);

        row.forEach((cell, i) => {
            doc
                .fillColor("#222222")
                .fontSize(7.5)
                .font("Helvetica")
                .text(
                    String(cell ?? "-"),
                    startX + i * colWidth + 4,
                    currentY + 4,
                    { width: colWidth - 8, ellipsis: true }
                )
        });

        // Row border

        doc
            .rect(startX, currentY, pageWidth, 18)
            .strokeColor("#E0E0E0")
            .lineWidth(0.3)
            .stroke();

        currentY += 19;
    });

    // Footer

    doc
        .moveTo(40, currentY + 8)
        .lineTo(800, currentY + 8)
        .strokeColor("#CCCCCC")
        .lineWidth(0.5)
        .stroke();

    doc
        .fontSize(8)
        .fillColor("#888888")
        .text(`Total Records: ${rows.length}`, startX, currentY + 12);

    doc
        .fontSize(8)
        .fillColor("#888888")
        .text(
            "Livestock Data Management System - Confidential",
            startX,
            currentY + 12,
            { align: "right", width: pageWidth }
        );

    doc.end();

};

// Excel generator

const generateExcel = async (res, title, headers, rows) => {
    const workbook = new ExcelJS.Workbook();

    workbook.creator = "Livestock Data Management System";
    workbook.created = new Date();
    workbook.modified = new Date();

    const worksheet = workbook.addWorksheet(title.substring(0, 30));

    // Title row

    worksheet.mergeCells(1, 1, 1, headers.length);
    const titleCell = worksheet.getCell("A1");
    titleCell.value = "Livestock Data Management System";
    titleCell.font = { bold: true, size: 14, color: { argb: "#FFFFFFFF" } };
    titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "#FF2C3E50" } };
    titleCell.alignment = { horizontal: "center", vertical: "middle" };
    worksheet.getRow(1).height = 28;

    // Subtitle row

    worksheet.mergeCells(2, 1, 2, headers.length);
    const subtitleCell = worksheet.getCell("A2");
    subtitleCell.value = title;
    subtitleCell.font = { bold: true, size: 11, color: { argb: "#FFFFFFFF" } };
    subtitleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "#FF2980B9" } };
    subtitleCell.alignment = { horizontal: "center", vertical: "middle" };
    worksheet.getRow(2).height = 22;

    // Generated date row

    worksheet.mergeCells(3, 1, 3, headers.length);
    const dateCell = worksheet.getCell("A3");
    dateCell.value = `Generated: ${new Date().toLocaleDateString("en-LK", { timeZone: "Asia/Colombo" })}`;
    dateCell.font = { size: 9, italic: true, color: { argb: "#FF666666" } };
    dateCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "#FFF0F4F8" } };
    dateCell.alignment = { horizontal: "center" };
    worksheet.getRow(3).height = 16;

    // Blank spacer row

    worksheet.addRow([]);

    // Header row

    const headerRow = worksheet.addRow(headers);
    headerRow.height = 22;
    headerRow.eachCell((cell) => {
        cell.font = { bold: true, color: { argb: "#FFFFFFFF" }, size: 10 };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "#FF1A252F" } };
        cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
        cell.border = {
            top: { style: "thin", color: { argb: '#FF2C3E50' } },
            bottom: { style: "thin", color: { argb: "#FF2C3E50" } },
            left: { style: "thin", color: { argb: "#FF2C3E50" } },
            right: { style: "thin", color: { argb: "#FF2C3E50" } }
        };
    });

    // Data rows

    rows.forEach((row, index) => {
        const dataRow = worksheet.addRow(row);
        dataRow.height = 18;
        const isEven = index % 2 === 0;

        dataRow.eachCell({ includeEmpty: true }, (cell) => {
            cell.fill = {
                type: "pattern",
                pattern: "solid",
                fgColor: { argb: isEven ? "#FFF7F9FC" : "#FFFFFFFF" }
            };
            cell.font = { size: 9, color: { argb: "#FF222222" } };
            cell.alignment = { vertical: "middle", wrapText: false };
            cell.border = {
                top: { style: "thin", color: { argb: "#FFE0E0E0" } },
                bottom: { style: "thin", color: { argb: "#FFE0E0E0" } },
                left: { style: "thin", color: { argb: "#FFE0E0E0" } },
                right: { style: "thin", color: { argb: "#FFE0E0E0" } }
            };
        });
    });

    // Total row

    worksheet.addRow([]);
    const totalRow = worksheet.addRow([`Total Records: ${rows.length}`]);
    totalRow.getCell(1).font = { bold: true, size: 9, color: { argb: "#FF2C3E50" } };

    // Footer row

    worksheet.mergeCells(
        worksheet.rowCount,
        1,
        worksheet.rowCount,
        headers.length
    );

    const footerRow = worksheet.addRow(["Livestock Data Management System - Confidential"]);
    worksheet.mergeCells(
        worksheet.rowCount,
        1,
        worksheet.rowCount,
        headers.length
    );
    
    const footerCell = footerRow.getCell(1);
    footerCell.font = { italic: true, size: 8, color: { argb: "#FF888888" } };
    footerCell.alignment = { horizontal: "center" };

    // Auto column width

    worksheet.columns.forEach((column, index) => {
        let maxLength = headers[index] ? headers[index].length : 10;

        column.eachCell({ includeEmpty: true }, (cell) => {
            const cellLength = cell.value ? String(cell.value).length : 0;

            if (cellLength > maxLength) maxLength = cellLength;
        });

        column.width = Math.min(maxLength + 4, 40);
    });

    // Send response

    res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );

    res.setHeader(
        "Content-Disposition",
        `attachment; filename=${title}.xlsx`
    );

    await workbook.xlsx.write(res);
    res.end();
};

module.exports = {
    generatePDF,
    generateExcel,
    formatDate
};