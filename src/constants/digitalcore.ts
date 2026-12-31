export const DIGITAL_CORE = {
  nom: 'Digital Core',
  siteWeb: 'https://raspy-credit-7f31.codacmichomalula.workers.dev',
  whatsapp: '0829122815',
  email: 'codacmichomalula@gmail.com',
};

export const POLITIQUE_CONFIDENTIALITE_URL = `${DIGITAL_CORE.siteWeb}/confidentialite.html`;
export const SUPPORT_URL = `${DIGITAL_CORE.siteWeb}/support.html`;

const INDICE_PAYS = '243';
const NUMERO_SANS_INDICE = '0829122815';

export const WHATSAPP_NUMERO_AFFICHE = NUMERO_SANS_INDICE;
export const WHATSAPP_NUMERO = `${INDICE_PAYS}${NUMERO_SANS_INDICE.replace(/\D/g, '').replace(/^0+/, '')}`;

export function lienWhatsApp(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(message)}`;
}

function estAppleMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function estAppareilMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /android|iphone|ipad|ipod|windows phone|iemobile|opera mini|mobile/i.test(
    navigator.userAgent,
  ) || estAppleMobile();
}

export function lienWhatsAppApplication(message: string): string {
  return `whatsapp://send?phone=${WHATSAPP_NUMERO}&text=${encodeURIComponent(message)}`;
}

export function lienWhatsAppNumero(_numero: string, message: string): string {
  return lienWhatsApp(message);
}

export function ouvrirWhatsApp(message: string, _numero: string = WHATSAPP_NUMERO): void {
  const lienWeb = lienWhatsApp(message);

  if (!estAppareilMobile()) {
    window.open(lienWeb, '_blank', 'noopener,noreferrer');
    return;
  }

  if (estAppleMobile()) {
    let passeEnArrierePlan = false;
    const surChangement = () => {
      if (document.visibilityState === 'hidden') passeEnArrierePlan = true;
    };
    const surDepart = () => {
      passeEnArrierePlan = true;
    };
    document.addEventListener('visibilitychange', surChangement);
    window.addEventListener('pagehide', surDepart);

    const lien = document.createElement('a');
    lien.href = lienWhatsAppApplication(message);
    lien.style.display = 'none';
    document.body.appendChild(lien);
    lien.click();
    document.body.removeChild(lien);

    window.setTimeout(() => {
      document.removeEventListener('visibilitychange', surChangement);
      window.removeEventListener('pagehide', surDepart);
      if (!passeEnArrierePlan && document.visibilityState === 'visible') {
        window.location.href = lienWeb;
      }
    }, 900);
    return;
  }

  window.location.href = lienWeb;
}
