import { escapeHtml, getSupabaseEnv, readJsonBody, sendJson } from './_utils.js';

async function sendResendEmail({ apiKey, from, to, subject, html, replyTo }) {
    const payload = { from, to: Array.isArray(to) ? to : [to], subject, html };
    if (replyTo) payload.reply_to = replyTo;

    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const text = await response.text();
        throw new Error(`Resend error (${response.status}): ${text}`);
    }
    return response.json();
}

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return sendJson(res, 405, { error: 'Método no permitido' });
    }

    let body;
    try {
        body = await readJsonBody(req);
    } catch {
        return sendJson(res, 400, { error: 'JSON inválido.' });
    }

    const clientName = String(body.clientName || '').trim();
    const clientEmail = String(body.clientEmail || '').trim();
    const clientPhone = String(body.clientPhone || '').trim();
    const projectDetails = String(body.projectDetails || '').trim();
    const serviceKey = String(body.serviceKey || '').trim();
    const serviceName = String(body.serviceName || '').trim();
    const packageName = String(body.packageName || '').trim();
    const packagePrice = String(body.packagePrice || '').trim();

    if (!clientName || !clientEmail || !projectDetails || !serviceKey || !serviceName) {
        return sendJson(res, 400, { error: 'Por favor completa nombre, correo y detalles del proyecto.' });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
        return sendJson(res, 400, { error: 'El correo electrónico no es válido.' });
    }

    const { supabaseUrl, supabaseServiceKey } = getSupabaseEnv();
    if (!supabaseUrl || !supabaseServiceKey) {
        return sendJson(res, 500, { error: 'Configuración de Supabase incompleta en el servidor.' });
    }

    const dbRes = await fetch(`${supabaseUrl}/rest/v1/quotes`, {
        method: 'POST',
        headers: {
            apikey: supabaseServiceKey,
            Authorization: `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json',
            Prefer: 'return=representation',
        },
        body: JSON.stringify({
            service_key: serviceKey,
            service_name: serviceName,
            package_name: packageName || null,
            package_price: packagePrice || null,
            client_name: clientName,
            client_email: clientEmail,
            client_phone: clientPhone || null,
            project_details: projectDetails,
            status: 'nueva',
        }),
    });

    if (!dbRes.ok) {
        const errText = await dbRes.text();
        console.error('Supabase insert error:', errText);
        return sendJson(res, 500, { error: 'No se pudo guardar la cotización en la base de datos.' });
    }

    const inserted = await dbRes.json();
    const quote = Array.isArray(inserted) ? inserted[0] : inserted;

    const resendKey = process.env.RESEND_API_KEY || '';
    const resendFrom = process.env.RESEND_FROM_EMAIL || 'Armando Villegas <contacto@villegas.cam>';
    const adminNotifyEmail = process.env.ADMIN_NOTIFY_EMAIL || 'ftsaevc@gmail.com';

    let emailSent = false;
    if (resendKey) {
        const pkgSummary = packageName
            ? `${escapeHtml(packageName)}${packagePrice ? ` (${escapeHtml(packagePrice)})` : ''}`
            : 'Cotización personalizada';

        try {
            await sendResendEmail({
                apiKey: resendKey,
                from: resendFrom,
                to: clientEmail,
                replyTo: adminNotifyEmail,
                subject: `Cotización recibida — ${serviceName} | Armando Villegas`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #111;">
                        <h2 style="margin-bottom: 8px;">¡Hola ${escapeHtml(clientName)}!</h2>
                        <p>Tu solicitud de cotización fue enviada con éxito. Estos son los datos registrados:</p>
                        <div style="background: #f5f5f5; padding: 16px; border-radius: 10px; margin: 16px 0;">
                            <p style="margin: 4px 0;"><strong>Servicio:</strong> ${escapeHtml(serviceName)}</p>
                            <p style="margin: 4px 0;"><strong>Paquete:</strong> ${pkgSummary}</p>
                            <p style="margin: 4px 0;"><strong>Detalles:</strong> ${escapeHtml(projectDetails)}</p>
                        </div>
                        <p>Revisaré tu proyecto y te responderé muy pronto.</p>
                        <p style="color: #666; font-size: 13px;">Armando Villegas · <a href="https://villegas.cam/">villegas.cam</a></p>
                    </div>
                `,
            });

            await sendResendEmail({
                apiKey: resendKey,
                from: resendFrom,
                to: adminNotifyEmail,
                replyTo: clientEmail,
                subject: `Nueva cotización: ${serviceName} (${clientName})`,
                html: `
                    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #111;">
                        <h2>Nueva cotización recibida</h2>
                        <p><strong>Cliente:</strong> ${escapeHtml(clientName)}</p>
                        <p><strong>Correo:</strong> ${escapeHtml(clientEmail)}</p>
                        <p><strong>Teléfono / WhatsApp:</strong> ${escapeHtml(clientPhone || 'No indicado')}</p>
                        <p><strong>Servicio:</strong> ${escapeHtml(serviceName)}</p>
                        <p><strong>Paquete:</strong> ${pkgSummary}</p>
                        <p><strong>Detalles:</strong><br>${escapeHtml(projectDetails)}</p>
                        <p style="margin-top: 20px;"><a href="https://villegas.cam/admin">Abrir panel /admin</a></p>
                    </div>
                `,
            });
            emailSent = true;
        } catch (emailErr) {
            console.error('Resend notification error:', emailErr);
        }
    }

    return sendJson(res, 201, {
        ok: true,
        quoteId: quote?.id || null,
        emailSent,
    });
}
