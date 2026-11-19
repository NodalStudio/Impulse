// Le formulaire de contact passe par une Azure Logic App et une connexion Gmail qui peut
// expirer : la page répond, l'envoi échoue, et rien ne le voit de l'extérieur. Quand un
// envoi est refusé, on prévient Sonde (l'outil de surveillance de Nodal), qui alerte.
// L'adresse est publique par nature (elle part dans le navigateur) : Sonde la limite.

const SONDE_ERRORS_URL = process.env.NEXT_PUBLIC_SONDE_ERRORS_URL || '';

type Options = { url?: string; fetchImpl?: typeof fetch };

/** Signale un envoi refusé. Ne contient rien du visiteur, n'échoue jamais. */
export async function reportContactFailure(cause: string, options: Options = {}): Promise<void> {
  const url = options.url ?? SONDE_ERRORS_URL;
  if (!url) return;
  try {
    await (options.fetchImpl ?? fetch)(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        level: 'error',
        message: `Formulaire de contact : envoi refusé (${cause})`,
        url: '/#contact',
      }),
      keepalive: true,
    });
  } catch {
    // Sonde injoignable : le visiteur voit déjà le message d'erreur du formulaire.
  }
}
