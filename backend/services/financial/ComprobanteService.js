// services/financial/ComprobanteService.js — Módulo 4: generación de comprobante PDF (ADR-REC-05/06)
const PDFDocument = require("pdfkit");

class ComprobanteService {
  generate(recibo, res) {
    const doc = new PDFDocument({ margin: 50 });
    doc.pipe(res);

    doc.fontSize(18).text("ResidentIA", { align: "center" });
    doc.fontSize(12).text("Comprobante de pago", { align: "center" });
    doc.moveDown(2);

    doc.fontSize(10);
    doc.text(`Edificio: ${recibo.buildingNombre || "-"}`);
    doc.text(`Departamento: ${recibo.depto}`);
    doc.text(`Propietario: ${recibo.propietario}`);
    doc.text(`Periodo: ${recibo.periodo}`);
    doc.moveDown();
    doc.text(`Monto total: S/ ${Number(recibo.monto).toFixed(2)}`);
    doc.text(`Monto abonado: S/ ${Number(recibo.abonado).toFixed(2)}`);
    doc.text(`Estado: ${recibo.estado}`);
    doc.text(`Fecha de vencimiento: ${recibo.fechaVencimiento}`);
    doc.moveDown(2);
    doc.fontSize(9).fillColor("gray").text(`Generado el ${new Date().toLocaleString("es-PE")}`, { align: "right" });

    doc.end();
  }
}

module.exports = ComprobanteService;
