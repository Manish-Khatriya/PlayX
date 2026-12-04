
package com.playx.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.playx.entity.Order;
import com.playx.entity.OrderItem;
import com.playx.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

  private final ObjectMapper objectMapper;

  @Value("${app.brevo.api-key:}")
  private String brevoApiKey;

  @Value("${app.mail.from:}")
  private String mailFrom;

  @Value("${app.mail.from-name:PlayX Gaming Store}")
  private String mailFromName;

  @Value("${app.cors.allowed-origins:http://localhost:5173}")
  private String frontendBaseUrl;

  private final HttpClient httpClient = HttpClient.newBuilder()
      .connectTimeout(Duration.ofSeconds(20))
      .build();

  public boolean isEmailConfigured() {
    return brevoApiKey != null && !brevoApiKey.isBlank()
        && mailFrom != null && !mailFrom.isBlank();
  }

  private boolean sendEmail(
      String toEmail,
      String toName,
      String subject,
      String textContent,
      String htmlContent,
      List<Map<String, String>> attachments) {
    if (!isEmailConfigured()) {
      log.error("Brevo email configuration is missing. Check BREVO_API_KEY and MAIL_FROM.");
      return false;
    }

    try {
      Map<String, Object> sender = new LinkedHashMap<>();
      sender.put("name", mailFromName);
      sender.put("email", mailFrom);

      Map<String, String> recipient = new LinkedHashMap<>();
      recipient.put("email", toEmail);

      if (toName != null && !toName.isBlank()) {
        recipient.put("name", toName);
      }

      Map<String, Object> payload = new LinkedHashMap<>();
      payload.put("sender", sender);
      payload.put("to", List.of(recipient));
      payload.put("subject", subject);
      payload.put("textContent", textContent);
      payload.put("htmlContent", htmlContent);

      if (attachments != null && !attachments.isEmpty()) {
        payload.put("attachment", attachments);
      }

      String json = objectMapper.writeValueAsString(payload);

      HttpRequest request = HttpRequest.newBuilder()
          .uri(URI.create("https://api.brevo.com/v3/smtp/email"))
          .timeout(Duration.ofSeconds(30))
          .header("api-key", brevoApiKey)
          .header("accept", "application/json")
          .header("content-type", "application/json")
          .POST(HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8))
          .build();

      HttpResponse<String> response = httpClient.send(
          request,
          HttpResponse.BodyHandlers.ofString());

      if (response.statusCode() == 201 || response.statusCode() == 202) {
        log.info("Email accepted by Brevo for {}", toEmail);
        return true;
      }

      log.error("Brevo email failed. HTTP status: {}, response: {}",
          response.statusCode(), response.body());
      return false;

    } catch (InterruptedException ex) {
      Thread.currentThread().interrupt();
      log.error("Brevo email request interrupted for {}", toEmail);
      return false;
    } catch (Exception ex) {
      log.error("Brevo email request failed for {}: {}", toEmail, ex.getMessage());
      return false;
    }
  }

  public boolean sendOtpEmail(
      String toEmail,
      String fullName,
      String otpCode,
      String purpose) {
    boolean registration = "REGISTER_VERIFY".equals(purpose);

    String subject = registration
        ? "PlayX — Verify Your Email Address"
        : "PlayX — Password Reset OTP";

    String body = registration
        ? String.format(
            "Hello %s,\n\nWelcome to PlayX Gaming Store!\n\n"
                + "Your 6-digit email verification OTP is: %s\n\n"
                + "This OTP is valid for 10 minutes. Enter it on the PlayX verification screen "
                + "to activate your account and sign in.\n\n— Team PlayX",
            fullName, otpCode)
        : String.format(
            "Hello %s,\n\nWe received a request to reset your PlayX account password.\n\n"
                + "Your 6-digit Password Reset OTP is: %s\n\n"
                + "This OTP is valid for 10 minutes. If you did not request this, "
                + "you can safely ignore this email.\n\n— Team PlayX",
            fullName, otpCode);

    String html = """
        <div style="font-family:Arial,sans-serif;background:#EDF4FD;padding:30px;">
          <div style="max-width:520px;margin:auto;background:white;padding:28px;border-radius:14px;">
            <h2 style="color:#1F5CEB;">PlayX Gaming Store</h2>
            <h3>%s</h3>
            <p>Hello <strong>%s</strong>,</p>
            <p>%s</p>
            <div style="background:#EDF4FD;padding:18px;text-align:center;border-radius:10px;">
              <strong style="font-size:30px;letter-spacing:8px;color:#1F5CEB;">%s</strong>
            </div>
            <p>This OTP is valid for 10 minutes.</p>
            <p style="color:#6A789A;">— Team PlayX</p>
          </div>
        </div>
        """.formatted(
        registration ? "Verify Your Email" : "Reset Your Password",
        escapeHtml(fullName),
        registration
            ? "Welcome to PlayX! Use the OTP below to verify your email address."
            : "Use the OTP below to reset your password.",
        otpCode);

    return sendEmail(
        toEmail, fullName, subject, body, html, null);
  }

  public void sendLoginSuccessEmail(User user) {
    if (user == null || user.getEmail() == null) {
      return;
    }

    String name = user.getFullName() == null
        ? "Gamer"
        : user.getFullName();

    String subject = "Successful Login — PlayX Gaming Store";

    String body = String.format(
        "Hello %s,\n\nYou have successfully signed in to your PlayX account.\n\n"
            + "If this was not you, please reset your password.\n\n— Team PlayX",
        name);

    String html = """
        <div style="font-family:Arial,sans-serif;background:#EDF4FD;padding:30px;">
          <div style="max-width:520px;margin:auto;background:white;padding:28px;border-radius:14px;">
            <h2 style="color:#1F5CEB;">PlayX Gaming Store</h2>
            <h3>Login Successful!</h3>
            <p>Hello <strong>%s</strong>,</p>
            <p>You have successfully signed in to your PlayX account.</p>
            <p>If this was not you, please reset your password immediately.</p>
            <p style="color:#6A789A;">— Team PlayX</p>
          </div>
        </div>
        """.formatted(escapeHtml(name));

    sendEmail(user.getEmail(), name, subject, body, html, null);
  }

  public void sendOrderConfirmationEmail(Order order, byte[] invoicePdf) {
    if (order == null || order.getUser() == null
        || order.getUser().getEmail() == null) {
      log.warn("Order confirmation email skipped: user/email missing");
      return;
    }

    try {
      String baseUrl = frontendBaseUrl.split(",")[0].trim();
      String trackUrl = baseUrl + "/orders/" + order.getId();

      String dateStr = order.getCreatedAt() != null
          ? order.getCreatedAt().format(
              DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a"))
          : "";

      StringBuilder rows = new StringBuilder();

      for (OrderItem item : order.getItems()) {
        rows.append("<tr>")
            .append("<td style='padding:10px 8px;border-bottom:1px solid #E5ECF6;'>")
            .append(escapeHtml(item.getProductName()))
            .append("</td>")
            .append("<td style='padding:10px 8px;text-align:center;'>")
            .append(item.getQuantity())
            .append("</td>")
            .append("<td style='padding:10px 8px;text-align:right;font-weight:700;'>₹")
            .append(item.getLineTotal().toPlainString())
            .append("</td></tr>");
      }

      String html = """
          <div style="font-family:Arial,sans-serif;background:#EDF4FD;padding:28px 16px;">
            <div style="max-width:620px;margin:auto;background:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #C8D2E5;">
              <div style="background:#1F5CEB;padding:26px 28px;color:#FFFFFF;">
                <h2>PlayX Gaming Store</h2>
                <h1>Order Confirmed!</h1>
                <p>Thank you for shopping with PlayX. Your invoice is attached.</p>
              </div>
              <div style="padding:24px 28px;">
                <p>Hi <strong>%s</strong>,</p>
                <p>Your order <strong>#%s</strong> placed on <strong>%s</strong> has been confirmed.</p>
                <table style="width:100%%;border-collapse:collapse;margin-bottom:18px;">
                  <thead><tr style="background:#EDF4FD;">
                    <th style="padding:10px;text-align:left;">Product</th>
                    <th style="padding:10px;text-align:center;">Qty</th>
                    <th style="padding:10px;text-align:right;">Total</th>
                  </tr></thead>
                  <tbody>%s</tbody>
                </table>
                <div style="background:#EDF4FD;padding:14px;border-radius:10px;">
                  <p>Payment Method: <strong>%s (%s)</strong></p>
                  <h3>Grand Total: ₹%s</h3>
                </div>
                <p><strong>Shipping Address:</strong><br/>%s<br/>Phone: %s</p>
                <p style="text-align:center;margin-top:24px;">
                  <a href="%s" style="background:#1F5CEB;color:white;padding:12px 24px;text-decoration:none;border-radius:8px;">
                    Track Your Order
                  </a>
                </p>
              </div>
              <div style="padding:14px;text-align:center;color:#6A789A;">
                PlayX Gaming Store • Play More. Win More.
              </div>
            </div>
          </div>
          """
          .formatted(
              escapeHtml(order.getUser().getFullName()),
              escapeHtml(order.getOrderNumber()),
              dateStr,
              rows.toString(),
              escapeHtml(order.getPaymentMethod()),
              escapeHtml(order.getPaymentStatus()),
              order.getGrandTotal().toPlainString(),
              escapeHtml(order.getShippingAddress()),
              escapeHtml(order.getShippingPhone()),
              trackUrl);

      String text = "Your PlayX order #" + order.getOrderNumber()
          + " is confirmed. Grand Total: ₹"
          + order.getGrandTotal().toPlainString()
          + ". Track your order: " + trackUrl;

      List<Map<String, String>> attachments = new ArrayList<>();

      if (invoicePdf != null && invoicePdf.length > 0) {
        Map<String, String> attachment = new LinkedHashMap<>();
        attachment.put(
            "name",
            "PlayX-Invoice-" + order.getOrderNumber() + ".pdf");
        attachment.put(
            "content",
            Base64.getEncoder().encodeToString(invoicePdf));
        attachments.add(attachment);
      }

      sendEmail(
          order.getUser().getEmail(),
          order.getUser().getFullName(),
          "PlayX Order Confirmed — #" + order.getOrderNumber(),
          text,
          html,
          attachments);

    } catch (Exception ex) {
      log.error("Failed to prepare order email for #{}: {}",
          order.getOrderNumber(), ex.getMessage());
    }
  }

  private String escapeHtml(String value) {
    if (value == null)
      return "";

    return value.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace("\"", "&quot;")
        .replace("'", "&#39;");
  }
}
