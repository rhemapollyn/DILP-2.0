interface CertificateInput {
  learnerName: string;
  trackName: string;
  completionDate: string;
  certificateId: string;
  isDemo: boolean;
}

interface LoadedImage {
  dataUrl: string;
  width: number;
  height: number;
}

async function loadImage(src: string): Promise<LoadedImage | null> {
  try {
    const response = await fetch(src);
    if (!response.ok) return null;
    const blob = await response.blob();
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("Could not read image"));
      reader.readAsDataURL(blob);
    });
    const size = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
      image.onerror = () => reject(new Error("Could not decode image"));
      image.src = dataUrl;
    });
    return { dataUrl, ...size };
  } catch {
    return null;
  }
}

function fit(image: LoadedImage, maxWidth: number, maxHeight: number) {
  const ratio = Math.min(maxWidth / image.width, maxHeight / image.height);
  return { width: image.width * ratio, height: image.height * ratio };
}

/**
 * Renders an A4-landscape certificate as a real PDF (text and vector shapes,
 * with the official DILP and Cedars logos embedded). Demonstration accounts get
 * an unmistakable demonstration label.
 */
export async function downloadCertificatePdf(input: CertificateInput): Promise<void> {
  // Loaded on demand: the PDF engine is not part of the initial bundle.
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const pageWidth = 297;
  const pageHeight = 210;

  // paper and brand frame
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageWidth, pageHeight, "F");
  doc.setFillColor(7, 31, 67);
  doc.rect(0, 0, pageWidth, 14, "F");
  doc.setFillColor(8, 70, 160);
  doc.rect(0, 14, pageWidth, 4, "F");
  doc.setFillColor(255, 201, 74);
  doc.rect(0, pageHeight - 12, pageWidth, 12, "F");
  doc.setDrawColor(8, 70, 160);
  doc.setLineWidth(0.8);
  doc.rect(12, 24, pageWidth - 24, pageHeight - 44);

  const [dilp, cedars] = await Promise.all([
    loadImage("/brand/dilp-mark.png"),
    loadImage("/brand/cedars-logo.png"),
  ]);

  if (dilp) {
    const size = fit(dilp, 30, 26);
    doc.addImage(dilp.dataUrl, "PNG", 22, 30, size.width, size.height);
  }
  if (cedars) {
    const size = fit(cedars, 42, 20);
    doc.addImage(cedars.dataUrl, "PNG", pageWidth - 22 - size.width, 30, size.width, size.height);
  }

  doc.setFont("helvetica", "bold");
  doc.setTextColor(7, 31, 67);
  doc.setFontSize(11);
  doc.text("DIGITAL INNOVATION AND LEADERSHIP PROGRAM", pageWidth / 2, 40, { align: "center" });

  doc.setFontSize(30);
  doc.setTextColor(8, 70, 160);
  doc.text("CERTIFICATE OF COMPLETION", pageWidth / 2, 62, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(102, 112, 133);
  doc.text("This is to certify that", pageWidth / 2, 80, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(28);
  doc.setTextColor(16, 24, 40);
  doc.text(input.learnerName, pageWidth / 2, 97, { align: "center" });

  doc.setDrawColor(255, 201, 74);
  doc.setLineWidth(1.4);
  doc.line(pageWidth / 2 - 55, 102, pageWidth / 2 + 55, 102);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11.5);
  doc.setTextColor(102, 112, 133);
  doc.text("has successfully completed the Digital Innovation and Leadership Program", pageWidth / 2, 113, {
    align: "center",
  });
  doc.text("in the learning track", pageWidth / 2, 119, { align: "center" });

  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(8, 70, 160);
  doc.text(input.trackName, pageWidth / 2, 130, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(102, 112, 133);
  doc.text(`Completed on ${input.completionDate}`, pageWidth / 2, 141, { align: "center" });
  doc.text(`Certificate ID: ${input.certificateId}`, pageWidth / 2, 147, { align: "center" });

  // signature areas
  doc.setDrawColor(16, 24, 40);
  doc.setLineWidth(0.5);
  doc.line(52, 172, 112, 172);
  doc.line(185, 172, 245, 172);
  doc.setFontSize(9.5);
  doc.setTextColor(16, 24, 40);
  doc.setFont("helvetica", "bold");
  doc.text("Programme Director", 82, 178, { align: "center" });
  doc.text("Cedars Productivity Centre", 215, 178, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setTextColor(102, 112, 133);
  doc.text("Signature", 82, 184, { align: "center" });
  doc.text("Designation", 215, 184, { align: "center" });

  if (input.isDemo) {
    doc.setFillColor(252, 229, 216);
    doc.rect(12, 188, pageWidth - 24, 9, "F");
    doc.setTextColor(162, 55, 20);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text(
      "DEMONSTRATION CERTIFICATE — issued to the DILP demo account. Not an official qualification.",
      pageWidth / 2,
      194,
      { align: "center" },
    );
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(7, 31, 67);
  doc.text("DILP prototype by Cedars Productivity Centre · Sample programme material", 16, 204);
  doc.text("Certificate ID: " + input.certificateId, pageWidth - 16, 204, { align: "right" });

  doc.save(`DILP-certificate-${input.certificateId}.pdf`);
}
