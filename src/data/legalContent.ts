/**
 * Privacy Policy and Terms & Conditions — shown in the popup (Footer, login, checkout) and on /policies/privacy,
 * /policies/terms. Edit the BUSINESS block below with your registered details; everything else reads from it.
 *
 * Markers inside text:  [[privacy]] [[terms]] open the popup · [[shipping]] [[returns]] link to those pages.
 */
export const LEGAL_VERSION = '2026-12-05';
export const LEGAL_UPDATED = '5 December 2026';

export const BUSINESS = {
  brand: 'Veda Structure',
  /** Registered / legal name of the business, if different from the brand. Leave '' to hide. */
  legalName: '',
  /** GSTIN, if you want it shown in the Terms. Leave '' to hide. */
  gstin: '',
  address: 'Varanasi, Uttar Pradesh 221001, India',
  email: 'support@vedastructure.com',
  phone: '+91 9621340116',
  website: 'www.vedastructure.com',
  /** Name of the Grievance Officer (required for Indian e-commerce). Leave '' to show only the designation. */
  grievanceOfficerName: '',
  jurisdictionCity: 'Varanasi, Uttar Pradesh',
};

export type Block = string | { list: string[] };
export interface LegalSection {
  id: string;
  title: string;
  blocks: Block[];
}
export interface LegalDoc {
  type: 'privacy' | 'terms';
  title: string;
  intro: string;
  sections: LegalSection[];
}

const contactLine = `${BUSINESS.brand}, ${BUSINESS.address} · Email: ${BUSINESS.email} · Phone: ${BUSINESS.phone}`;
const officer = BUSINESS.grievanceOfficerName
  ? `${BUSINESS.grievanceOfficerName}, Grievance Officer`
  : 'The Grievance Officer';

export const PRIVACY: LegalDoc = {
  type: 'privacy',
  title: 'Privacy Policy',
  intro: `This Privacy Policy explains what personal information ${BUSINESS.brand} ("we", "us", "our") collects when you browse or buy on ${BUSINESS.website} (the "Site"), why we collect it, who we share it with, how long we keep it and what choices you have. We handle your information in line with the Information Technology Act, 2000, the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011 and the Digital Personal Data Protection Act, 2023, as applicable.`,
  sections: [
    {
      id: 'who',
      title: '1. Who we are',
      blocks: [
        `${BUSINESS.brand} is an online store for Rudraksha, gemstones, bracelets, yantras, puja kits and related spiritual products and services, operated from ${BUSINESS.address}. For the purposes of this policy, we are the "data fiduciary" for the personal data you give us.`,
        `By using the Site, placing an order or logging in with your mobile number, you confirm that you have read this policy and consent to the handling of your information as described here.`,
      ],
    },
    {
      id: 'collect',
      title: '2. Information we collect',
      blocks: [
        'Information you give us:',
        {
          list: [
            'Identity and contact details — name, mobile number, email address.',
            'Delivery and billing details — shipping address, PIN code, landmark, and the name of the person receiving the order.',
            'Order details — products, quantities, sizes/variants, coupon codes, order history, delivery and return status.',
            'Login details — your mobile number and the one-time password (OTP) you use to sign in. We do not ask you to create a password. Guest browsing and guest buying are available.',
            'Optional details — for example birth date, time and place, rashi or purpose, if you share them to get a product recommendation, an astrology consultation or a puja booking; names and gotra for a sankalp; product reviews, ratings, photos and messages you send us (including on WhatsApp, phone or email).',
          ],
        },
        'Information collected automatically:',
        {
          list: [
            'Device and usage data — IP address, browser type, device type, operating system, pages viewed, time spent, referring page, and approximate location derived from the IP address.',
            'Cookies and similar technologies — see section 7.',
          ],
        },
        'Information from others:',
        {
          list: [
            'Our checkout, payment and logistics partners tell us whether a payment succeeded, the status of a shipment, and any delivery issue.',
            'If you contact us through a social platform or messaging app, we receive what you send and your public profile name.',
          ],
        },
        'We do not knowingly collect Aadhaar, PAN, bank or card numbers, passwords, or health information through the Site. Card, UPI and net-banking details are entered on the secure pages of our payment partners and are not stored by us.',
      ],
    },
    {
      id: 'use',
      title: '3. How we use your information',
      blocks: [
        {
          list: [
            'To create, confirm, pack, ship and deliver your order, and to send order, payment, dispatch and delivery updates by SMS, WhatsApp, email or phone.',
            'To log you in securely using a mobile OTP and to keep your cart, wishlist and saved addresses.',
            'To process payments, prevent fraud and misuse, verify Cash on Delivery orders where offered, and resolve payment failures and refunds.',
            'To handle returns, replacements, refunds, complaints and customer-support requests.',
            'To provide recommendations, consultations, energisation or puja services you ask for.',
            'To improve the Site, our products and our service, and to understand which pages and offers work.',
            'To send offers, new-arrival and festival updates and our newsletter — only if you subscribed or agreed, and you can stop at any time (section 12).',
            'To comply with tax, accounting, consumer-protection and other legal obligations, and to establish or defend legal claims.',
          ],
        },
      ],
    },
    {
      id: 'basis',
      title: '4. Consent and other lawful grounds',
      blocks: [
        'We process your personal data (a) with your consent — for example when you accept this policy at checkout, subscribe to the newsletter or share optional details; and (b) for the "legitimate uses" the law allows without consent — for example to fulfil an order you placed, to comply with a legal obligation, or to respond to a medical or safety emergency.',
        'You can withdraw consent at any time by writing to us (section 10). Withdrawal does not affect processing already done, and we may not be able to complete an order or provide a service that needs the information you withdrew.',
      ],
    },
    {
      id: 'share',
      title: '5. Who we share your information with',
      blocks: [
        'We do not sell your personal information. We share it only as needed to run the store, and only with the following kinds of recipients:',
        {
          list: [
            'Store and checkout platforms — Shopify (store, product and order management) and Shiprocket / Fastrr (checkout, address capture and order flow).',
            'Payment partners — payment gateways and banks, UPI apps and wallet providers that process your payment (for example Easebuzz, Razorpay-type gateways and UPI networks).',
            'Logistics partners — courier and shipping aggregators and their delivery staff, who receive your name, phone number and address to deliver your parcel.',
            'Communication providers — SMS/OTP, WhatsApp and email services that send you verification codes and order updates.',
            'Technology providers — hosting (for example Vercel), analytics, error monitoring and security services that help us run the Site.',
            'Professional advisers, auditors, and authorities — where required by law, court order or a lawful government request, or to protect our rights, customers or the public.',
            'A buyer or successor — if our business is reorganised, merged or sold, your information may transfer to the new owner who must continue to honour this policy.',
          ],
        },
        'These providers may use your information only to provide their service to us and under their own confidentiality and security obligations. Some of them may store or process data on servers outside India; where that happens we rely on providers that apply appropriate safeguards and on what Indian law permits.',
      ],
    },
    {
      id: 'payments',
      title: '6. Payments',
      blocks: [
        'Payments are processed on the secure pages of our payment partners, which follow industry standards such as PCI-DSS. We receive confirmation of the payment (status, amount, transaction reference) but not your full card number, CVV, UPI PIN or net-banking credentials.',
      ],
    },
    {
      id: 'cookies',
      title: '7. Cookies and similar technologies',
      blocks: [
        'We use cookies and local storage to keep the Site working and to improve it:',
        {
          list: [
            'Essential — keep your cart, wishlist, login session and checkout progress; remember that you accepted our terms.',
            'Performance and analytics — count visits and see which pages are useful, so we can fix and improve them.',
            'Marketing — only if enabled, to measure the performance of our ads and show relevant offers.',
          ],
        },
        'You can block or delete cookies in your browser settings. If you block essential cookies, parts of the Site (such as the cart and checkout) may not work.',
      ],
    },
    {
      id: 'retention',
      title: '8. How long we keep your information',
      blocks: [
        'We keep personal data only for as long as needed for the purpose it was collected, and then delete or anonymise it. Order, invoice and payment records are kept for the period required by tax, accounting and consumer laws. Support conversations are kept for as long as needed to resolve the issue and handle any follow-up or dispute. Newsletter details are kept until you unsubscribe. Data in backups is removed in the normal backup cycle.',
      ],
    },
    {
      id: 'security',
      title: '9. Security',
      blocks: [
        'We use reasonable security practices — encrypted (HTTPS) connections, access controls, and trusted providers — to protect your information against unauthorised access, loss or misuse. No method of transmission or storage is completely secure, so we cannot guarantee absolute security. Please keep your phone and OTP private, and tell us at once if you suspect misuse of your account.',
        'If a personal data breach affecting you occurs, we will inform you and the authorities as required by law.',
      ],
    },
    {
      id: 'rights',
      title: '10. Your rights and choices',
      blocks: [
        'Subject to applicable law, you may ask us to:',
        {
          list: [
            'give you a summary of the personal data we hold about you and the parties we have shared it with;',
            'correct or update inaccurate or incomplete data;',
            'erase your data when it is no longer needed for the purpose it was collected or for a legal obligation;',
            'withdraw your consent, including to marketing messages;',
            'nominate another person to exercise these rights on your behalf if you die or become unable to do so; and',
            'give you a way to raise a grievance (section 15).',
          ],
        },
        `To use any of these rights, write to ${BUSINESS.email} from the email or mobile number linked to your orders. We may need to verify your identity first, and we will respond within a reasonable time.`,
      ],
    },
    {
      id: 'children',
      title: '11. Children',
      blocks: [
        'The Site is meant for adults. We do not knowingly collect personal data of anyone under 18 without verifiable consent of a parent or lawful guardian. If you believe a child has given us personal data without such consent, contact us and we will delete it.',
      ],
    },
    {
      id: 'marketing',
      title: '12. Marketing messages',
      blocks: [
        'We send promotional messages only to people who subscribed or agreed. You can unsubscribe through the link in any email, by replying STOP to an SMS where offered, or by writing to us. Service messages about an order you placed (such as OTPs, payment and delivery updates) are not marketing and will continue while your order is open.',
      ],
    },
    {
      id: 'links',
      title: '13. Links to other sites',
      blocks: [
        'The Site may link to other websites and social-media pages (for example Instagram, YouTube, Facebook and LinkedIn) that we do not control. Their privacy practices are their own; please read their policies.',
      ],
    },
    {
      id: 'changes',
      title: '14. Changes to this policy',
      blocks: [
        'We may update this policy from time to time to reflect changes in law or in how we work. The "Last updated" date shows the latest version. If a change is significant, we will give notice on the Site, and where the law requires it, ask for your consent again. Continuing to use the Site after an update means you accept it.',
      ],
    },
    {
      id: 'grievance',
      title: '15. Grievance officer and contact',
      blocks: [
        `If you have a question, complaint or request about your personal data, contact ${officer}:`,
        { list: [`${BUSINESS.brand}, ${BUSINESS.address}`, `Email: ${BUSINESS.email}`, `Phone: ${BUSINESS.phone}`] },
        'We will acknowledge your complaint within 48 hours and aim to resolve it within one month. If you are not satisfied, you may approach the Data Protection Board of India or the relevant consumer authority as provided by law.',
      ],
    },
  ],
};

export const TERMS: LegalDoc = {
  type: 'terms',
  title: 'Terms & Conditions',
  intro: `These Terms & Conditions ("Terms") govern your use of ${BUSINESS.website} (the "Site") and every purchase you make from ${BUSINESS.brand}. Please read them together with our [[privacy]], Shipping Policy ([[shipping]]) and Return & Exchange Policy ([[returns]]). By browsing the Site, logging in, or placing an order you agree to these Terms. If you do not agree, please do not use the Site.`,
  sections: [
    {
      id: 'about',
      title: '1. About us and these Terms',
      blocks: [
        `The Site is operated by ${BUSINESS.legalName || BUSINESS.brand}${BUSINESS.legalName ? ` (trading as ${BUSINESS.brand})` : ''}, ${BUSINESS.address}${BUSINESS.gstin ? `, GSTIN ${BUSINESS.gstin}` : ''}. Contact: ${BUSINESS.email}, ${BUSINESS.phone}.`,
        'This is an electronic record under the Information Technology Act, 2000 and the rules made under it. It does not need any physical or digital signature.',
      ],
    },
    {
      id: 'eligibility',
      title: '2. Eligibility and your account',
      blocks: [
        'You must be at least 18 years old and able to enter a binding contract under Indian law to place an order. If you are younger, a parent or guardian must place the order.',
        'You can browse and buy as a guest, or log in using your mobile number and a one-time password (OTP). You are responsible for keeping your phone and OTP private and for everything done through your login. Please give true, current and complete details, including a reachable phone number and a complete delivery address.',
      ],
    },
    {
      id: 'products',
      title: '3. Products and descriptions',
      blocks: [
        'Our products — Rudraksha beads, gemstones, crystal bracelets, yantras, puja kits, and similar items — are natural or hand-crafted. Please expect natural variation:',
        {
          list: [
            'Colour, texture, surface lines, shape, size, weight, mukhi (face) formation, inclusions and finish can differ slightly from photos and between pieces. Photos are for illustration, and screens show colours differently.',
            'Sizes, weights and dimensions are approximate unless stated. Gemstone weights are given in ratti/carat as listed on the product page.',
            'Where we state that a product is lab-certified, the certificate or report issued by the named laboratory applies to that product.',
            'We make reasonable efforts to keep descriptions, images, availability and prices accurate, but errors can occur. We may correct them, and may cancel an order affected by an obvious error (see section 6).',
          ],
        },
      ],
    },
    {
      id: 'spiritual',
      title: '4. Spiritual and religious products — important notice',
      blocks: [
        'Our products and services are offered in the traditions of Vedic and Indian culture, astrology and devotion. Descriptions of benefits, planets, mukhis, deities, rashis and uses reflect traditional beliefs and practices and the experience of devotees.',
        {
          list: [
            'We do not guarantee any particular result, spiritual, personal, financial, professional, health-related or otherwise. Results are a matter of personal belief and experience and differ from person to person.',
            'Our products, astrology readings, consultations and puja services are not medical, psychological, legal, financial or professional advice and are not a substitute for it. Please consult a qualified professional for such matters.',
            'Consultations and recommendations are given in good faith by astrologers and pandits based on the information you supply; you decide whether and how to follow them.',
            'Practices vary between families and lineages. Please follow the guidance of your own pandit or tradition where it differs from what we describe.',
          ],
        },
      ],
    },
    {
      id: 'pricing',
      title: '5. Prices, taxes and offers',
      blocks: [
        'All prices are in Indian Rupees (INR). Unless stated, prices include applicable taxes such as GST; shipping charges, if any, are shown before you pay. Free-shipping thresholds, coupons, discounts and "compare-at" prices are promotional and may change or end at any time without notice. A coupon cannot be exchanged for cash and may not be combined with other offers unless stated.',
      ],
    },
    {
      id: 'orders',
      title: '6. Placing and accepting orders',
      blocks: [
        'Your order is an offer to buy. It becomes a contract when we confirm it (for example by an order-confirmation message) and, for prepaid orders, when payment is received.',
        'We may refuse, limit or cancel an order — before or after confirmation — if: an item is out of stock or no longer available; there is a pricing, description or technical error; payment is not received or is declined; we cannot verify your details or suspect fraud, misuse or resale abuse; the address is not serviceable; or we are prevented by law or by events beyond our control. If we cancel a paid order, we will refund the full amount to the original payment method.',
        'You can ask to cancel an order before it is dispatched by contacting us. Once dispatched, the Return & Exchange Policy applies.',
        'Before you complete a booking you will be asked to accept these Terms and our Privacy Policy. Without that acceptance we cannot take the order.',
      ],
    },
    {
      id: 'payment',
      title: '7. Payment',
      blocks: [
        'Payment is made through our checkout partner (Shiprocket / Fastrr) and its payment gateways using the methods shown at checkout, such as UPI, cards, net banking, wallets and, where offered, Cash on Delivery. By paying you confirm that you are authorised to use the chosen method. Your card or UPI details are handled by the payment partner, not stored by us.',
        'If money is debited but the order is not confirmed, or a payment fails, the amount is normally returned to the same method within 5–7 business days, depending on your bank. Contact us with the transaction reference if it is delayed. For Cash on Delivery, please keep the exact amount ready; repeated refusal of COD parcels may lead us to withdraw COD for you.',
      ],
    },
    {
      id: 'shipping',
      title: '8. Shipping and delivery',
      blocks: [
        'We ship across India through courier partners. Delivery times shown are estimates and not guaranteed; they can be affected by location, weather, festivals, courier delays and other causes. Please see our Shipping Policy ([[shipping]]) for current timelines and charges.',
        'Please give a complete, correct address and phone number. We are not responsible for delay or non-delivery caused by wrong or incomplete details, an unreachable phone, or refusal to accept the parcel; re-delivery or return charges may apply in such cases.',
        'Risk in the goods passes to you on delivery. We strongly recommend recording an unboxing video when you open the parcel — it is needed to support any claim for damage or a wrong item.',
      ],
    },
    {
      id: 'returns',
      title: '9. Cancellations, returns, refunds and exchanges',
      blocks: [
        'If you receive a damaged, defective or incorrect item, you may request a replacement within 7 days of delivery, with an unboxing video and clear photos as proof, by contacting us. Our full rules are in the Return & Exchange Policy ([[returns]]), which forms part of these Terms.',
        {
          list: [
            'Because our products are natural and personal in nature, we do not accept returns for change of mind, or for natural variation in colour, shape, size, lines or mukhi formation that is within what is described on the page.',
            'Customised, personalised, resized or specially made items, and items that have been energised, consecrated (pran pratishtha) or used, worn or damaged by the customer, cannot be returned unless they arrived defective or incorrect.',
            'Returned items must be unused, with original packaging, tags and any certificate.',
            'Approved refunds are made to the original payment method within 5–7 business days after we receive and check the item. A replacement is sent instead where you prefer it or where the same item is available.',
          ],
        },
        'Nothing in these Terms limits any right you have under the Consumer Protection Act, 2019 or the Consumer Protection (E-Commerce) Rules, 2020.',
      ],
    },
    {
      id: 'services',
      title: '10. Energisation, puja and consultation services',
      blocks: [
        'Where we offer energisation, online puja, pandit or astrology consultation services, the date and time depend on the muhurta, the availability of the pandit or astrologer and, for kits and puja, the details and names you supply. We will confirm the schedule with you; you must provide accurate information (names, gotra, birth details, address). Services are provided on the basis described in section 4 and, once performed, are not refundable except where we failed to perform them. If you ask to reschedule, we will try to accommodate within reason.',
      ],
    },
    {
      id: 'content',
      title: '11. Reviews and content you submit',
      blocks: [
        'If you post a review, photo, video or message, you confirm that it is truthful, is your own and does not break any law or anyone\'s rights. You give us a free, non-exclusive, worldwide licence to display, reproduce and use it on the Site and in our marketing, with your first name or initials. We may edit, decline or remove content that is false, abusive, unlawful, promotional or off-topic, and are not obliged to publish any review.',
      ],
    },
    {
      id: 'ip',
      title: '12. Intellectual property',
      blocks: [
        `All content on the Site — text, images, graphics, logos, product photographs, videos, layout and software — belongs to ${BUSINESS.brand} or its licensors and is protected by law. You may view and print pages for personal, non-commercial use. You may not copy, scrape, reproduce, sell or create derivative works from the Site or its content without our written permission. Product and brand names of third parties belong to their owners.`,
      ],
    },
    {
      id: 'conduct',
      title: '13. Acceptable use',
      blocks: [
        'You agree not to: use the Site for unlawful, fraudulent or abusive purposes; place orders you do not intend to accept or pay for; use stolen or unauthorised payment methods; misuse coupons or offers; interfere with or attempt to break the security or operation of the Site; use bots, scrapers or automated tools without our permission; or post content that is defamatory, obscene, hateful or infringes rights. We may suspend or block access and cancel orders for breach of these rules.',
      ],
    },
    {
      id: 'thirdparty',
      title: '14. Third-party services and links',
      blocks: [
        'Checkout, payments, delivery, messaging and similar services are provided by third parties (for example Shiprocket / Fastrr, payment gateways and courier companies) and may be subject to their own terms. Links to other websites are for convenience only and we are not responsible for their content or practices.',
      ],
    },
    {
      id: 'disclaimer',
      title: '15. Disclaimer of warranties',
      blocks: [
        'The Site and its content are provided "as is" and "as available". To the fullest extent permitted by law, we do not give any warranty that the Site will be uninterrupted, secure or error-free, or that any spiritual, astrological or traditional benefit will be obtained. This does not affect rights you have as a consumer that cannot be excluded by law.',
      ],
    },
    {
      id: 'liability',
      title: '16. Limitation of liability',
      blocks: [
        'To the fullest extent permitted by law, we are not liable for any indirect, incidental, special or consequential loss, or for loss of profit, opportunity, data or goodwill, arising from your use of the Site or our products and services. Our total liability for any claim relating to an order is limited to the amount you paid for that order. Nothing in these Terms excludes liability that cannot be excluded under Indian law, such as for fraud or for death or personal injury caused by our negligence.',
      ],
    },
    {
      id: 'indemnity',
      title: '17. Indemnity',
      blocks: [
        `You agree to compensate ${BUSINESS.brand}, its owners and staff for any loss, claim or expense (including reasonable legal fees) arising from your breach of these Terms, your misuse of the Site, or content you submit that breaks the law or another person's rights.`,
      ],
    },
    {
      id: 'force',
      title: '18. Events beyond our control',
      blocks: [
        'We are not responsible for delay or failure to perform caused by events beyond our reasonable control, such as natural disasters, epidemics, strikes, transport or courier disruption, power or internet failure, government action, or failure of third-party systems. Where possible we will tell you and offer a revised date or a refund.',
      ],
    },
    {
      id: 'privacy',
      title: '19. Privacy',
      blocks: [
        'How we collect and use your personal data is described in our [[privacy]], which forms part of these Terms. By accepting these Terms you also accept that policy.',
      ],
    },
    {
      id: 'grievance',
      title: '20. Grievance redressal',
      blocks: [
        `If you have a complaint about a product, service or the Site, contact ${officer}:`,
        { list: [`${BUSINESS.brand}, ${BUSINESS.address}`, `Email: ${BUSINESS.email}`, `Phone: ${BUSINESS.phone}`] },
        'We will acknowledge your complaint within 48 hours and redress it within one month of receipt, as required by the Consumer Protection (E-Commerce) Rules, 2020.',
      ],
    },
    {
      id: 'law',
      title: '21. Governing law and disputes',
      blocks: [
        `These Terms are governed by the laws of India. Please first contact us so we can try to resolve any dispute amicably. Subject to any consumer right to approach a consumer forum of your choice under the Consumer Protection Act, 2019, the courts at ${BUSINESS.jurisdictionCity} have exclusive jurisdiction over any dispute arising from these Terms or your use of the Site.`,
      ],
    },
    {
      id: 'general',
      title: '22. General',
      blocks: [
        {
          list: [
            'Changes — we may update these Terms from time to time. The version in force when you place an order applies to that order. Continued use of the Site after a change means you accept it.',
            'Severability — if any part of these Terms is found invalid, the rest remains in force.',
            'No waiver — if we do not enforce a right, it does not mean we give it up.',
            'Entire agreement — these Terms, the Privacy Policy, the Shipping Policy and the Return & Exchange Policy are the whole agreement between you and us about the Site and your orders.',
            'Assignment — you may not transfer your rights under these Terms; we may transfer ours to a successor of our business.',
          ],
        },
        `Questions about these Terms? ${contactLine}`,
      ],
    },
  ],
};

export const LEGAL_DOCS = { privacy: PRIVACY, terms: TERMS } as const;
export type LegalType = keyof typeof LEGAL_DOCS;