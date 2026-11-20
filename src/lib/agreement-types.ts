export type AgreementPricing = {
  currency: 'USD';
  basePrice: number;
  taxes: number;
  total: number;
  kickoffDeposit: number;
  depositPercent: 40;
};

export type AgreementData = {
  agreementId: string;
  generatedAt: string;
  client: {
    name: string;
    company: string;
    email: string;
    phone: string;
  };
  project: {
    title: string;
    packageId: string;
    packageName: string;
  };
  pricing: AgreementPricing;
};
