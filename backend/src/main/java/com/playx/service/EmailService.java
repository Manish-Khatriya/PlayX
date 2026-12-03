package com.playx.service;

import com.playx.entity.Order;
import com.playx.entity.OrderItem;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    @Value("${spring.mail.username:}")
    private String mailUsername;

    @Value("${spring.mail.password:}")
    private String mailPassword;

    @Value("${app.cors.allowed-origins:http://localhost:5173}")
    private String frontendBaseUrl;

    public boolean isSmtpConfigured() {
        return mailUsername != null && !mailUsername.isBlank()
                && mailPassword != null && !mailPassword.isBlank();
    }

    public boolean sendOtpEmail(String toEmail, String fullName, String otpCode, String purpose) {
        String subject = "REGISTER_VERIFY".equals(purpose)
                ? "PlayX — Verify Your Email Address (OTP: " + otpCode + ")"
                : "PlayX — Password Reset OTP (" + otpCode + ")";

        String body = "REGISTER_VERIFY".equals(purpose)
                ? String.format(
                    "Hello %s,\n\nWelcome to PlayX Gaming Store!\n\nYour 6-digit email verification OTP is: %s\n\nThis OTP is valid for 10 minutes. Enter it on the PlayX verification screen to activate your account and sign in.\n\n— Team PlayX",
                    fullName, otpCode)
                : String.format(
                    "Hello %s,\n\nWe received a request to reset your PlayX account password.\n\nYour 6-digit Password Reset OTP is: %s\n\nThis OTP is valid for 10 minutes. If you did not request this, you can safely ignore this email.\n\n— Team PlayX",
                    fullName, otpCode);

        if (!isSmtpConfigured()) {
            log.info("[PlayX DEV OTP] To: {} | Purpose: {} | OTP: {}", toEmail, purpose, otpCode);
            return false;
        }

        try {
            SimpleMailMessage message = new SimpleMailMessage();
            message.setFrom(mailUsername);
            message.setTo(toEmail);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
            log.info("OTP email sent to {} for {}", toEmail, purpose);
            return true;
        } catch (Exception ex) {
            log.error("Failed to send OTP email to {}: {}", toEmail, ex.getMessage());
            return false;
        }
    }

    public void sendOrderConfirmationEmail(Order order, byte[] invoicePdf) {
        if (!isSmtpConfigured() || order.getUser() == null || order.getUser().getEmail() == null) {
            log.info("[PlayX Order Email Skipped] Order #{} for {}", order.getOrderNumber(),
                    order.getUser() != null ? order.getUser().getEmail() : "unknown");
            return;
        }

        try {
            String baseUrl = frontendBaseUrl.split(",")[0].trim();
            String trackUrl = baseUrl + "/orders/" + order.getId();
            String dateStr = order.getCreatedAt() != null
                    ? order.getCreatedAt().format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a"))
                    : "";

            StringBuilder rows = new StringBuilder();
            for (OrderItem item : order.getItems()) {
                rows.append("<tr>")
                    .append("<td style='padding:10px 8px;border-bottom:1px solid #E5ECF6;font-size:13px;color:#12141D;'>")
                    .append(escapeHtml(item.getProductName()))
                    .append("</td>")
                    .append("<td style='padding:10px 8px;border-bottom:1px solid #E5ECF6;text-align:center;font-size:13px;color:#6A789A;'>")
                    .append(item.getQuantity())
                    .append("</td>")
                    .append("<td style='padding:10px 8px;border-bottom:1px solid #E5ECF6;text-align:right;font-size:13px;font-weight:700;color:#12141D;'>&#8377;")
                    .append(item.getLineTotal().toPlainString())
                    .append("</td>")
                    .append("</tr>");
            }

            String html = """
                <div style="font-family:Inter,Arial,sans-serif;background:#EDF4FD;padding:28px 16px;">
                  <div style="max-width:620px;margin:0 auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #C8D2E5;">
                    <div style="background:linear-gradient(120deg,#1F5CEB,#163281);padding:26px 28px;color:#FFFFFF;">
                      <div style="display:inline-block;background:#FFFFFF;color:#1F5CEB;font-weight:800;font-size:18px;padding:6px 14px;border-radius:10px;letter-spacing:-0.5px;">
                        Play<span style="color:#163281;">X</span>
                      </div>
                      <h1 style="margin:16px 0 4px;font-size:22px;font-weight:800;">Order Confirmed!</h1>
                      <p style="margin:0;font-size:13px;color:#DDE9FA;">Thank you for shopping with PlayX Gaming Store. Your invoice PDF is attached below.</p>
                    </div>
                    <div style="padding:24px 28px;">
                      <p style="margin:0 0 14px;font-size:14px;color:#12141D;">Hi <strong>%s</strong>,</p>
                      <p style="margin:0 0 18px;font-size:13px;color:#6A789A;line-height:1.6;">
                        Your order <strong style="color:#1F5CEB;">#%s</strong> placed on <strong>%s</strong> has been confirmed.
                      </p>
                      <table style="width:100%%;border-collapse:collapse;margin-bottom:18px;">
                        <thead>
                          <tr style="background:#EDF4FD;">
                            <th style="padding:10px 8px;text-align:left;font-size:11px;text-transform:uppercase;color:#163281;">Product</th>
                            <th style="padding:10px 8px;text-align:center;font-size:11px;text-transform:uppercase;color:#163281;">Qty</th>
                            <th style="padding:10px 8px;text-align:right;font-size:11px;text-transform:uppercase;color:#163281;">Total</th>
                          </tr>
                        </thead>
                        <tbody>%s</tbody>
                      </table>
                      <div style="background:#EDF4FD;border-radius:12px;padding:14px 16px;margin-bottom:20px;font-size:13px;">
                        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
                          <span style="color:#6A789A;">Payment Method:</span>
                          <strong style="color:#12141D;">%s (%s)</strong>
                        </div>
                        <div style="display:flex;justify-content:space-between;font-size:16px;margin-top:8px;">
                          <strong style="color:#12141D;">Grand Total:</strong>
                          <strong style="color:#1F5CEB;">&#8377;%s</strong>
                        </div>
                      </div>
                      <div style="background:#FCFDFE;border:1px solid #C8D2E5;border-radius:12px;padding:12px 16px;margin-bottom:22px;font-size:12px;color:#6A789A;">
                        <strong style="color:#12141D;">Shipping Address:</strong><br/>%s<br/>Phone: %s
                      </div>
                      <div style="text-align:center;">
                        <a href="%s" style="display:inline-block;background:#1F5CEB;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;padding:12px 28px;border-radius:10px;">
                          Track Your Order &rarr;
                        </a>
                      </div>
                    </div>
                    <div style="background:#F5F8FC;padding:14px 28px;text-align:center;font-size:11px;color:#6A789A;border-top:1px solid #E5ECF6;">
                      PlayX Gaming Store &bull; Play More. Win More. &bull; support@playxstore.in
                    </div>
                  </div>
                </div>
                """.formatted(
                    escapeHtml(order.getUser().getFullName()),
                    escapeHtml(order.getOrderNumber()),
                    dateStr,
                    rows.toString(),
                    escapeHtml(order.getPaymentMethod()),
                    escapeHtml(order.getPaymentStatus()),
                    order.getGrandTotal().toPlainString(),
                    escapeHtml(order.getShippingAddress() != null ? order.getShippingAddress() : ""),
                    escapeHtml(order.getShippingPhone() != null ? order.getShippingPhone() : ""),
                    trackUrl
            );

            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, "UTF-8");
            helper.setFrom(mailUsername);
            helper.setTo(order.getUser().getEmail());
            helper.setSubject("PlayX Order Confirmed — #" + order.getOrderNumber());
            helper.setText(html, true);

            if (invoicePdf != null && invoicePdf.length > 0) {
                helper.addAttachment(
                        "PlayX-Invoice-" + order.getOrderNumber() + ".pdf",
                        new ByteArrayResource(invoicePdf),
                        "application/pdf"
                );
            }

            mailSender.send(mimeMessage);
            log.info("Order confirmation email + PDF invoice sent to {} for #{}",
                    order.getUser().getEmail(), order.getOrderNumber());
        } catch (Exception ex) {
            log.error("Failed to send order confirmation email for #{}: {}",
                    order.getOrderNumber(), ex.getMessage());
        }
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }
}
