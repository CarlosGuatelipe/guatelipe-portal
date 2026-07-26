/**
 * Integração com o Mercado Pago (PIX) via API REST — sem SDK/dependências.
 * O ACCESS_TOKEN fica só no servidor.
 */
import { config } from '../config.js';

const MP = 'https://api.mercadopago.com';

/** Cria uma cobrança PIX e retorna o QR (copia-e-cola + imagem base64). */
export async function createPixPayment({ amount, description, email, idempotencyKey }) {
  const res = await fetch(MP + '/v1/payments', {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + config.mercadoPagoToken,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': idempotencyKey,
    },
    body: JSON.stringify({
      transaction_amount: Number(amount),
      description: description || 'Pagamento',
      payment_method_id: 'pix',
      payer: { email: email || 'cliente@example.com' },
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Falha ao gerar PIX no Mercado Pago.');
  const tx = data.point_of_interaction && data.point_of_interaction.transaction_data;
  return {
    id: String(data.id),
    status: data.status,
    qrCode: tx ? tx.qr_code : '',
    qrCodeBase64: tx ? tx.qr_code_base64 : '',
    ticketUrl: tx ? tx.ticket_url : '',
  };
}

/** Consulta o status de um pagamento (approved | pending | rejected | ...). */
export async function getPaymentStatus(id) {
  const res = await fetch(MP + '/v1/payments/' + id, {
    headers: { Authorization: 'Bearer ' + config.mercadoPagoToken },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Falha ao consultar pagamento.');
  return data.status;
}
