/**
 * `title` is the H1 and breadcrumb; `metaTitle` (optional) is the <title>.
 *
 * Nothing here states a fact the shop has not given yet: delivery delays, fees, return conditions,
 * the legal identity (company name, RC, ICE, address) and the CNDP declaration number must be added
 * by the owner before launch, in both languages. Fees and contact details come from Admin.
 */
export type StaticPage = { title: string; metaTitle?: string; description: string; sections: { heading?: string; body: string[] }[] };

export const STATIC_PAGES: Record<string, StaticPage> = {
  "a-propos": {
    title: "À propos d'Electro Ibtisam",
    description: "Electro Ibtisam, boutique marocaine d'électroménager pensée pour offrir : commandez de l'étranger ou d'une autre ville, nous livrons chez vos proches au Maroc.",
    sections: [
      {
        body: [
          "Ibtisam veut dire sourire. C'est celui de la personne qui ouvre la porte et découvre l'appareil qu'on lui offre.",
          "Electro Ibtisam est une boutique en ligne d'électroménager au Maroc, faite pour ceux qui vivent loin de leur famille : à l'étranger ou dans une autre ville. Vous choisissez l'appareil, vous écrivez le mot de la carte, et le colis est livré chez vos proches.",
        ],
      },
      {
        heading: "Ce que vous pouvez attendre",
        body: [
          "Des prix affichés TTC en dirhams, avec la garantie indiquée sur la fiche lorsqu'elle est connue.",
          "Deux façons de payer un cadeau : le destinataire paie à la livraison, ou vous payez par virement quand la boutique le propose.",
          "Un lien de suivi privé pour vous, et une photo de la livraison seulement si le destinataire l'accepte.",
        ],
      },
    ],
  },
  "livraison-retours": {
    title: "Livraison & retours",
    metaTitle: "Livraison au Maroc, paiement et retours",
    description: "Livraison à domicile au Maroc, chez vous ou chez vos proches, paiement à la livraison ou par virement pour les cadeaux, retours et garantie.",
    sections: [
      {
        heading: "Livraison",
        body: [
          "Nous livrons à l'adresse indiquée à la commande : la vôtre, ou celle de la personne à qui vous offrez l'appareil.",
          "Les frais et le délai dépendent de la ville. Ils s'affichent à la commande lorsqu'ils sont connus, sinon nous les confirmons par téléphone avant d'expédier.",
          "Après la commande, nous appelons pour confirmer l'adresse et le jour de livraison. Pour un cadeau, nous appelons aussi le destinataire.",
        ],
      },
      {
        heading: "Paiement",
        body: [
          "À la livraison : en espèces, après avoir vérifié le colis en présence du livreur. Pour un cadeau, c'est le destinataire qui paie, et le montant figure sur le bon de livraison.",
          "Par virement : proposé pour les cadeaux lorsque la boutique a publié ses coordonnées bancaires. La commande est préparée une fois le virement reçu.",
        ],
      },
      {
        heading: "Retours et échanges",
        body: [
          "Pour un produit endommagé ou non conforme, contactez-nous avec le numéro de commande : nous convenons ensemble de l'échange ou du remboursement.",
          "Vous pouvez aussi exercer le droit de rétractation dans le délai prévu par la loi n° 31-08 sur la protection du consommateur.",
        ],
      },
      {
        heading: "Garantie",
        body: ["La durée de garantie est indiquée sur la fiche de chaque produit lorsqu'elle est connue. Si elle n'y figure pas, demandez-la avant de commander."],
      },
    ],
  },
  contact: {
    title: "Contactez-nous",
    description: "Contactez Electro Ibtisam pour une question sur un appareil, un cadeau ou une livraison.",
    sections: [
      {
        body: [
          "Pour une question sur un appareil, un cadeau à préparer ou une livraison en cours, écrivez-nous ou appelez-nous avec le numéro de commande si vous en avez un.",
        ],
      },
    ],
  },
  "conditions-generales": {
    title: "Conditions générales de vente",
    description: "Conditions générales de vente de la boutique en ligne Electro Ibtisam.",
    sections: [
      { heading: "1. Objet", body: ["Les présentes conditions régissent les ventes conclues sur le site Electro Ibtisam, y compris les commandes livrées à une autre personne que l'acheteur (cadeaux)."] },
      { heading: "2. Prix", body: ["Les prix sont indiqués en dirhams marocains toutes taxes comprises. Les frais de livraison sont précisés avant la validation de la commande ou confirmés par téléphone."] },
      { heading: "3. Commande", body: ["La commande est confirmée par téléphone. Pour un cadeau, l'acheteur garantit que le destinataire accepte d'être contacté pour la livraison. La boutique peut annuler une commande en cas d'indisponibilité ou d'informations erronées."] },
      { heading: "4. Paiement", body: ["En espèces à la livraison, par l'acheteur ou par le destinataire d'un cadeau, ou par virement bancaire lorsque la boutique le propose. Une commande payée par virement est préparée après réception du virement."] },
      { heading: "5. Livraison et retours", body: ["Voir la page Livraison & retours."] },
      { heading: "6. Droit applicable", body: ["Les présentes conditions sont soumises au droit marocain, notamment la loi n° 31-08 édictant des mesures de protection du consommateur."] },
    ],
  },
  confidentialite: {
    title: "Politique de confidentialité",
    description: "Comment Electro Ibtisam utilise et protège vos données et celles de vos proches.",
    sections: [
      {
        body: [
          "Les données saisies à la commande (vos nom, téléphone, pays et e-mail ; pour un cadeau, le nom, le téléphone et l'adresse du destinataire) servent uniquement à traiter, livrer et suivre la commande.",
          "Le lien de suivi privé ne montre ni l'adresse ni le téléphone du destinataire. Une photo de la livraison n'est prise et montrée à l'acheteur que si le destinataire l'accepte ; il peut retirer son accord, la photo est alors supprimée.",
          "Aucun message n'est envoyé automatiquement au destinataire : l'acheteur choisit de le prévenir lui-même par WhatsApp.",
          "Conformément à la loi n° 09-08 relative à la protection des personnes physiques à l'égard du traitement des données à caractère personnel, vous disposez d'un droit d'accès, de rectification et d'opposition.",
          "Vos données ne sont jamais vendues à des tiers.",
        ],
      },
    ],
  },
};

/** Arabic versions (faithful translations of the French pages above). Legal pages should be reviewed by a lawyer. */
export const STATIC_PAGES_AR: Record<keyof typeof STATIC_PAGES, StaticPage> = {
  "a-propos": {
    title: "من نحن",
    description: "إلكترو ابتسام، متجر مغربي للأجهزة الكهرومنزلية مصمم للإهداء: اطلب من الخارج أو من مدينة أخرى، ونوصل إلى أحبابك في المغرب.",
    sections: [
      {
        body: [
          "ابتسام هي الابتسامة: ابتسامة من يفتح الباب ويجد الجهاز الذي أُهدي إليه.",
          "إلكترو ابتسام متجر إلكتروني للأجهزة الكهرومنزلية في المغرب، لمن يعيش بعيداً عن عائلته في الخارج أو في مدينة أخرى. تختار الجهاز، وتكتب كلمة البطاقة، ويُوصل الطرد إلى بيت أحبابك.",
        ],
      },
      {
        heading: "ما يمكنك انتظاره",
        body: [
          "أسعار معروضة بالدرهم شاملة للضرائب، مع مدة الضمان في صفحة المنتج عندما تكون معروفة.",
          "طريقتان لدفع ثمن الهدية: يدفع المستلم عند الاستلام، أو تدفع أنت بالتحويل البنكي عندما يقترحه المتجر.",
          "رابط تتبع خاص بك، وصورة التوصيل فقط إذا وافق المستلم.",
        ],
      },
    ],
  },
  "livraison-retours": {
    title: "التوصيل والإرجاع",
    metaTitle: "التوصيل في المغرب، الدفع والإرجاع",
    description: "التوصيل إلى المنازل في المغرب، إليك أو إلى أحبابك، الدفع عند الاستلام أو بالتحويل للهدايا، الإرجاع والضمان.",
    sections: [
      {
        heading: "التوصيل",
        body: [
          "نوصل إلى العنوان المكتوب في الطلب: عنوانك، أو عنوان الشخص الذي تهديه الجهاز.",
          "تختلف المصاريف والمدة حسب المدينة، وتظهر عند الطلب إذا كانت معروفة، وإلا نؤكدها بالهاتف قبل الإرسال.",
          "بعد الطلب نتصل لتأكيد العنوان ويوم التوصيل، وفي حالة الهدية نتصل بالمستلم أيضاً.",
        ],
      },
      {
        heading: "الدفع",
        body: [
          "عند الاستلام: نقداً بعد التحقق من الطرد أمام الموزع. في حالة الهدية يدفع المستلم، والمبلغ مكتوب في وصل التوصيل.",
          "بالتحويل البنكي: متاح للهدايا عندما ينشر المتجر معلوماته البنكية، ويُجهز الطلب بعد وصول التحويل.",
        ],
      },
      {
        heading: "الإرجاع والاستبدال",
        body: [
          "إذا وصل المنتج متضرراً أو غير مطابق، تواصلوا معنا برقم الطلب لنتفق على الاستبدال أو الاسترداد.",
          "يمكنكم أيضاً ممارسة حق التراجع داخل الأجل الذي ينص عليه القانون رقم 31-08 المتعلق بحماية المستهلك.",
        ],
      },
      {
        heading: "الضمان",
        body: ["مدة الضمان مذكورة في صفحة كل منتج عندما تكون معروفة. إذا لم تجدوها، اسألوا عنها قبل الطلب."],
      },
    ],
  },
  contact: {
    title: "اتصلوا بنا",
    description: "تواصلوا مع إلكترو ابتسام لأي سؤال عن جهاز أو هدية أو توصيل.",
    sections: [
      {
        body: ["لأي سؤال عن جهاز أو هدية تريد تحضيرها أو توصيل جارٍ، راسلونا أو اتصلوا بنا مع رقم الطلب إن وُجد."],
      },
    ],
  },
  "conditions-generales": {
    title: "الشروط العامة للبيع",
    description: "الشروط العامة للبيع في متجر إلكترو ابتسام الإلكتروني.",
    sections: [
      { heading: "1. الموضوع", body: ["تنظم هذه الشروط البيوع المبرمة على موقع إلكترو ابتسام، بما فيها الطلبات التي تُوصل إلى شخص غير المشتري (الهدايا)."] },
      { heading: "2. الأسعار", body: ["الأسعار معروضة بالدرهم المغربي شاملة لجميع الضرائب. تُحدد مصاريف التوصيل قبل تأكيد الطلب أو تُؤكد بالهاتف."] },
      { heading: "3. الطلب", body: ["يُؤكد الطلب بالهاتف. في حالة الهدية، يضمن المشتري أن المستلم يقبل أن نتصل به من أجل التوصيل. ويمكن للمتجر إلغاء الطلب في حالة عدم توفر المنتج أو خطأ في المعلومات."] },
      { heading: "4. الأداء", body: ["نقداً عند الاستلام، من طرف المشتري أو مستلم الهدية، أو بالتحويل البنكي عندما يقترحه المتجر. يُجهز الطلب المدفوع بالتحويل بعد وصول التحويل."] },
      { heading: "5. التوصيل والإرجاع", body: ["انظروا صفحة التوصيل والإرجاع."] },
      { heading: "6. القانون المطبق", body: ["تخضع هذه الشروط للقانون المغربي، ولا سيما القانون رقم 31-08 القاضي بتحديد تدابير لحماية المستهلك."] },
    ],
  },
  confidentialite: {
    title: "سياسة الخصوصية",
    description: "كيف يستعمل إلكترو ابتسام معطياتكم ومعطيات أحبابكم ويحميها.",
    sections: [
      {
        body: [
          "المعطيات المكتوبة عند الطلب (اسمكم وهاتفكم وبلدكم وبريدكم الإلكتروني، وفي حالة الهدية اسم المستلم وهاتفه وعنوانه) تُستعمل فقط لمعالجة الطلب وتوصيله وتتبعه.",
          "رابط التتبع الخاص لا يعرض عنوان المستلم ولا هاتفه. ولا تُلتقط صورة التوصيل ولا تُعرض على المشتري إلا بموافقة المستلم، ويمكنه سحب موافقته فتُحذف الصورة.",
          "لا تُرسل أي رسالة إلى المستلم تلقائياً: المشتري هو من يختار إخباره بنفسه عبر واتساب.",
          "طبقاً للقانون رقم 09-08 المتعلق بحماية الأشخاص الذاتيين تجاه معالجة المعطيات ذات الطابع الشخصي، لكم حق الولوج والتصحيح والتعرض.",
          "لا نبيع معطياتكم لأي طرف آخر أبداً.",
        ],
      },
    ],
  },
};
