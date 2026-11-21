declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const slots = Array.from(
  document.querySelectorAll<HTMLModElement>('[data-adsense-slot]:not([data-adsense-initialized])'),
);

if (slots.length > 0) {
  const clientId = slots[0]?.dataset.adClient;
  if (clientId) {
    const alreadyLoaded = Array.from(document.scripts)
      .some((script) => script.dataset.adsenseLoader === clientId);

    if (!alreadyLoaded) {
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.dataset.adsenseLoader = clientId;
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
      document.head.append(script);
    }

    window.adsbygoogle = window.adsbygoogle || [];
    for (const slot of slots) {
      slot.dataset.adsenseInitialized = 'true';
      window.adsbygoogle.push({});
    }
  }
}

export {};
