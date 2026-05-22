import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import { PdfExportDetails, PdfExportMode } from '../components/PdfExportModal';

export const handlePdfExport = async (
    mode: PdfExportMode,
    details: PdfExportDetails,
    wsElement: HTMLElement,
    title: string,
    onSuccess: () => void,
    onError: (msg: string) => void
) => {
    // Validation
    const isAssessmentNumberValid = /^[a-z0-9]{10}$/i.test(details.assessmentNumber.trim());

    if (mode === 'individual') {
        if (!details.name.trim() || !details.grade.trim() || !isAssessmentNumberValid) {
            onError('Complete the individual work fields. Assessment number must be exactly 10 letters or numbers.');
            return;
        }
    } else {
        const memberNames = details.memberList.split(',').map(n => n.trim()).filter(n => n);

        if (
            !details.groupName.trim() ||
            !details.groupGrade.trim() ||
            !details.memberCount ||
            details.memberCount < 1 ||
            memberNames.length !== details.memberCount
        ) {
            onError('Complete the group name, grade, and give one comma-separated name for each group member.');
            return;
        }
    }

    try {
        const canvas = await html2canvas(wsElement, {
            scale: 2, // Better resolution
            useCORS: true,
        });
        const imgData = canvas.toDataURL('image/png');

        const pdf = new jsPDF({
            orientation: 'portrait',
            unit: 'pt',
            format: 'a4'
        });

        const pageWidth = pdf.internal.pageSize.getWidth();
        const margin = 40;

        // Add Header
        pdf.setFontSize(18);
        pdf.setFont('helvetica', 'bold');
        pdf.text(title, margin, margin + 20);

        pdf.setFontSize(12);
        pdf.setFont('helvetica', 'normal');
        let y = margin + 50;

        if (mode === 'individual') {
            pdf.text(`Name: ${details.name}`, margin, y);
            y += 20;
            pdf.text(`Grade: ${details.grade}`, margin, y);
            y += 20;
            pdf.text(`Assessment Number: ${details.assessmentNumber}`, margin, y);
        } else {
            pdf.text(`Group Name: ${details.groupName}`, margin, y);
            y += 20;
            pdf.text(`Group Grade: ${details.groupGrade}`, margin, y);
            y += 20;
            const splitMembers = pdf.splitTextToSize(`Members (${details.memberCount}): ${details.memberList}`, pageWidth - (margin * 2));
            pdf.text(splitMembers, margin, y);
            y += (splitMembers.length * 15);
        }

        y += 20;

        // Calculate Image dimensions to fit within PDF width
        const imgProps = pdf.getImageProperties(imgData);
        const pdfWidth = pageWidth - (margin * 2);
        const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;

        // Add Image
        pdf.addImage(imgData, 'PNG', margin, y, pdfWidth, pdfHeight);

        y += pdfHeight + 30;

        // Add Timestamp
        pdf.setFontSize(10);
        pdf.setTextColor(150);
        pdf.text(`Exported on: ${new Date().toLocaleString()}`, margin, y);

        // Save PDF
        const fileName = mode === 'individual' 
            ? `${details.name.replace(/\s+/g, '_')}_${title.replace(/\s+/g, '_')}.pdf`
            : `${details.groupName.replace(/\s+/g, '_')}_${title.replace(/\s+/g, '_')}.pdf`;
            
        pdf.save(fileName);
        onSuccess();
    } catch (err) {
        console.error("PDF Export failed:", err);
        onError('An error occurred while generating the PDF.');
    }
};
