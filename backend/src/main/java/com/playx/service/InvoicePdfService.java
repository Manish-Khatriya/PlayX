package com.playx.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.*;
import com.playx.entity.Order;
import com.playx.entity.OrderItem;
import org.springframework.stereotype.Service;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.time.format.DateTimeFormatter;

@Service
public class InvoicePdfService {

    private static final Color ROYAL_BLUE = new Color(31, 92, 235);
    private static final Color DEEP_NAVY = new Color(22, 50, 129);
    private static final Color LIGHT_ICE = new Color(237, 244, 253);
    private static final Color BORDER_GRAY = new Color(200, 210, 229);
    private static final Color TEXT_DARK = new Color(18, 20, 29);
    private static final Color TEXT_MUTED = new Color(106, 120, 154);

    public byte[] generateInvoicePdf(Order order) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font brandFont = new Font(Font.HELVETICA, 22, Font.BOLD, Color.WHITE);
            Font subWhiteFont = new Font(Font.HELVETICA, 10, Font.NORMAL, new Color(221, 233, 250));
            Font sectionFont = new Font(Font.HELVETICA, 11, Font.BOLD, DEEP_NAVY);
            Font boldFont = new Font(Font.HELVETICA, 10, Font.BOLD, TEXT_DARK);
            Font regularFont = new Font(Font.HELVETICA, 10, Font.NORMAL, TEXT_DARK);
            Font mutedFont = new Font(Font.HELVETICA, 9, Font.NORMAL, TEXT_MUTED);
            Font totalFont = new Font(Font.HELVETICA, 13, Font.BOLD, ROYAL_BLUE);

            // Header Banner
            PdfPTable header = new PdfPTable(2);
            header.setWidthPercentage(100);
            header.setWidths(new float[]{60, 40});

            PdfPCell leftHeader = new PdfPCell();
            leftHeader.setBackgroundColor(ROYAL_BLUE);
            leftHeader.setBorder(Rectangle.NO_BORDER);
            leftHeader.setPadding(16);
            leftHeader.addElement(new Paragraph("PlayX Gaming Store", brandFont));
            leftHeader.addElement(new Paragraph("Play More. Win More. | Official Tax Invoice", subWhiteFont));

            PdfPCell rightHeader = new PdfPCell();
            rightHeader.setBackgroundColor(ROYAL_BLUE);
            rightHeader.setBorder(Rectangle.NO_BORDER);
            rightHeader.setPadding(16);
            rightHeader.setHorizontalAlignment(Element.ALIGN_RIGHT);
            Paragraph invNo = new Paragraph("INVOICE #" + order.getOrderNumber(),
                    new Font(Font.HELVETICA, 12, Font.BOLD, Color.WHITE));
            invNo.setAlignment(Element.ALIGN_RIGHT);
            String dateStr = order.getCreatedAt() != null
                    ? order.getCreatedAt().format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a"))
                    : "";
            Paragraph invDate = new Paragraph("Date: " + dateStr, subWhiteFont);
            invDate.setAlignment(Element.ALIGN_RIGHT);
            rightHeader.addElement(invNo);
            rightHeader.addElement(invDate);

            header.addCell(leftHeader);
            header.addCell(rightHeader);
            doc.add(header);

            doc.add(Chunk.NEWLINE);

            // Billing & Order Meta Grid
            PdfPTable infoTable = new PdfPTable(2);
            infoTable.setWidthPercentage(100);
            infoTable.setSpacingAfter(14);

            PdfPCell billTo = new PdfPCell();
            billTo.setBackgroundColor(LIGHT_ICE);
            billTo.setBorderColor(BORDER_GRAY);
            billTo.setPadding(12);
            billTo.addElement(new Paragraph("DELIVERED TO", sectionFont));
            billTo.addElement(new Paragraph(order.getShippingFullName() != null ? order.getShippingFullName() : order.getUser().getFullName(), boldFont));
            billTo.addElement(new Paragraph(order.getShippingAddress() != null ? order.getShippingAddress() : "", regularFont));
            billTo.addElement(new Paragraph("Phone: " + (order.getShippingPhone() != null ? order.getShippingPhone() : "N/A"), mutedFont));
            billTo.addElement(new Paragraph("Email: " + order.getUser().getEmail(), mutedFont));

            PdfPCell orderMeta = new PdfPCell();
            orderMeta.setBackgroundColor(LIGHT_ICE);
            orderMeta.setBorderColor(BORDER_GRAY);
            orderMeta.setPadding(12);
            orderMeta.addElement(new Paragraph("ORDER SUMMARY", sectionFont));
            orderMeta.addElement(new Paragraph("Order ID: #" + order.getOrderNumber(), boldFont));
            orderMeta.addElement(new Paragraph("Payment Method: " + order.getPaymentMethod(), regularFont));
            orderMeta.addElement(new Paragraph("Payment Status: " + order.getPaymentStatus(), regularFont));
            orderMeta.addElement(new Paragraph("Order Status: " + order.getOrderStatus(), regularFont));
            orderMeta.addElement(new Paragraph("Delivery: " + order.getDeliveryOption(), mutedFont));

            infoTable.addCell(billTo);
            infoTable.addCell(orderMeta);
            doc.add(infoTable);

            // Items Table
            PdfPTable itemsTable = new PdfPTable(4);
            itemsTable.setWidthPercentage(100);
            itemsTable.setWidths(new float[]{48, 12, 20, 20});
            itemsTable.setSpacingAfter(14);

            String[] cols = {"Product", "Qty", "Unit Price (INR)", "Total (INR)"};
            for (int i = 0; i < cols.length; i++) {
                PdfPCell th = new PdfPCell(new Phrase(cols[i], new Font(Font.HELVETICA, 10, Font.BOLD, Color.WHITE)));
                th.setBackgroundColor(DEEP_NAVY);
                th.setBorderColor(DEEP_NAVY);
                th.setPadding(9);
                if (i > 0) th.setHorizontalAlignment(Element.ALIGN_RIGHT);
                itemsTable.addCell(th);
            }

            for (OrderItem item : order.getItems()) {
                PdfPCell c1 = new PdfPCell(new Phrase(item.getProductName(), regularFont));
                c1.setBorderColor(BORDER_GRAY);
                c1.setPadding(8);

                PdfPCell c2 = new PdfPCell(new Phrase(String.valueOf(item.getQuantity()), regularFont));
                c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
                c2.setBorderColor(BORDER_GRAY);
                c2.setPadding(8);

                PdfPCell c3 = new PdfPCell(new Phrase("Rs. " + item.getUnitPrice().toPlainString(), regularFont));
                c3.setHorizontalAlignment(Element.ALIGN_RIGHT);
                c3.setBorderColor(BORDER_GRAY);
                c3.setPadding(8);

                PdfPCell c4 = new PdfPCell(new Phrase("Rs. " + item.getLineTotal().toPlainString(), boldFont));
                c4.setHorizontalAlignment(Element.ALIGN_RIGHT);
                c4.setBorderColor(BORDER_GRAY);
                c4.setPadding(8);

                itemsTable.addCell(c1);
                itemsTable.addCell(c2);
                itemsTable.addCell(c3);
                itemsTable.addCell(c4);
            }
            doc.add(itemsTable);

            // Totals Box
            PdfPTable totals = new PdfPTable(2);
            totals.setWidthPercentage(45);
            totals.setHorizontalAlignment(Element.ALIGN_RIGHT);

            addTotalRow(totals, "Subtotal", "Rs. " + order.getSubtotal().toPlainString(), regularFont, boldFont);
            addTotalRow(totals, "Shipping",
                    order.getShippingCharge().signum() == 0 ? "FREE" : "Rs. " + order.getShippingCharge().toPlainString(),
                    regularFont, boldFont);
            if (order.getDiscount() != null && order.getDiscount().signum() > 0) {
                addTotalRow(totals, "Discount", "-Rs. " + order.getDiscount().toPlainString(), regularFont, boldFont);
            }
            addTotalRow(totals, "Grand Total", "Rs. " + order.getGrandTotal().toPlainString(), boldFont, totalFont);
            doc.add(totals);

            doc.add(Chunk.NEWLINE);
            Paragraph footer = new Paragraph(
                    "Thank you for shopping with PlayX Gaming Store! For support, contact support@playxstore.in",
                    mutedFont
            );
            footer.setAlignment(Element.ALIGN_CENTER);
            doc.add(footer);

            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate invoice PDF: " + e.getMessage(), e);
        }
    }

    private void addTotalRow(PdfPTable table, String label, String value, Font lf, Font vf) {
        PdfPCell c1 = new PdfPCell(new Phrase(label, lf));
        c1.setBorder(Rectangle.BOTTOM);
        c1.setBorderColor(BORDER_GRAY);
        c1.setPadding(6);

        PdfPCell c2 = new PdfPCell(new Phrase(value, vf));
        c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
        c2.setBorder(Rectangle.BOTTOM);
        c2.setBorderColor(BORDER_GRAY);
        c2.setPadding(6);

        table.addCell(c1);
        table.addCell(c2);
    }
}
