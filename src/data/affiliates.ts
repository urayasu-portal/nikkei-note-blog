// A8.netのWeb用HTMLを案件ごとに原文のまま保存する。
// 未取得の枠は空欄。URL・文言・計測画像を分割して組み直さない。
// HTMLはリポジトリ内で内容を確認した広告素材に限定し、記事や入力値を混ぜない。
export type AffiliateCategory = 'securities' | 'ideco';

interface Affiliate {
  id: string;
  name: string;
  category: AffiliateCategory;
  status: 'approved' | 'pending';
  html: string;
  riskNotice?: {
    before: string;
    linkText: string;
    after: string;
    href: string;
  };
}

const affiliates: Affiliate[] = [
  {
    id: 'matsui-securities',
    name: '松井証券',
    category: 'securities',
    status: 'approved',
    html: '',
  },
  {
    id: 'dmm-kabu',
    name: 'DMM 株',
    category: 'securities',
    status: 'approved',
    html: '',
    // プログラム指定の案内は広告コードの外に表示する。
    riskNotice: {
      before: '投資にかかる手数料、リスク等については',
      linkText: 'こちら',
      after: 'をご参照ください。',
      href: 'https://kabu.dmm.com/lp/ad-aa/general/',
    },
  },
  {
    id: 'matsui-ideco',
    name: '松井証券のiDeCo',
    category: 'ideco',
    status: 'approved',
    html: '',
  },
];

export function activeAffiliates(category: string | string[]) {
  const categories = Array.isArray(category) ? category : [category];
  return affiliates.filter((item) =>
    categories.includes(item.category) && item.status === 'approved' && item.html.trim().length > 0
  );
}

// MDX本文の各枠と同じ条件で記事冒頭のPR表記を出す。
export function hasBodyAffiliate(body: string) {
  for (const [, category] of body.matchAll(/<AffiliateCTA\b[^>]*?\bcategory\s*=\s*["']([^"']+)["']/g)) {
    if (activeAffiliates(category).length > 0) return true;
  }
  return false;
}
