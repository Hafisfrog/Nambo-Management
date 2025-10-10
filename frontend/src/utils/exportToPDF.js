import jsPDF from "jspdf";
import html2canvas from "html2canvas";

export async function exportNodeToPDF(node, filename = "report.pdf") {
  const canvas = await html2canvas(node, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
  const imgData = canvas.toDataURL("image/png");

  const pdf = new jsPDF({ orientation: "p", unit: "pt", format: "a4" });
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  const ratio = Math.min(pageW / canvas.width, pageH / canvas.height);
  const imgW = canvas.width * ratio;
  const imgH = canvas.height * ratio;
  const x = (pageW - imgW) / 2;
  const y = 24;

  pdf.addImage(imgData, "PNG", x, y, imgW, imgH);
  pdf.save(filename);
}

export async function exportManyNodesToPDF(nodes, filename = "reports.pdf") {
  const pdf = new jsPDF({ orientation: "p", unit: "pt", format: "a4" });
  let first = true;

  for (const node of nodes) {
    const canvas = await html2canvas(node, { scale: 2, useCORS: true, backgroundColor: "#ffffff" });
    const imgData = canvas.toDataURL("image/png");

    const pageW = pdf.internal.pageSize.getWidth();
    const pageH = pdf.internal.pageSize.getHeight();
    const ratio = Math.min(pageW / canvas.width, pageH / canvas.height);
    const imgW = canvas.width * ratio;
    const imgH = canvas.height * ratio;
    const x = (pageW - imgW) / 2;
    const y = 24;

    if (!first) pdf.addPage();
    pdf.addImage(imgData, "PNG", x, y, imgW, imgH);
    first = false;
  }

  pdf.save(filename);
}
