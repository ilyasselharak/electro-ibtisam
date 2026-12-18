// Gift ideas by recipient and by occasion. Each idea points to real categories of the catalogue
// (src/data/categories.ts): products are read live from those categories, never listed by hand.
// The copy says why a kind of appliance suits the person or the moment; it makes no claim about
// sales, popularity or customers.

import type { Relationship } from "@convex/lib/gift";

type Text = { name: string; title: string; metaTitle: string; metaDescription: string; intro: string; body: string[] };
export type GiftPick = { category: string; fr: string; ar: string };
export type GiftGuide = {
  slug: string;
  kind: "recipient" | "occasion";
  /** Preselected relationship at checkout when the visitor came from this guide. */
  relationship?: Relationship;
  picks: GiftPick[];
  fr: Text;
  ar: Text;
};

export const GIFT_GUIDES: GiftGuide[] = [
  {
    slug: "pour-maman",
    kind: "recipient",
    relationship: "MAMAN",
    picks: [
      { category: "machines-a-laver", fr: "Pour que la lessive ne prenne plus l'après-midi.", ar: "حتى لا يأخذ الغسيل كل المساء." },
      { category: "petrins-machines-a-pates", fr: "Le pain, les msemen et les gâteaux de fête, sans pétrir à la main.", ar: "الخبز والمسمن وحلويات العيد دون عجن باليد." },
      { category: "friteuses-sans-huile", fr: "Les frites et le poulet dorés avec très peu d'huile.", ar: "بطاطس ودجاج محمران بقليل من الزيت." },
      { category: "blenders-mixeurs", fr: "Jus, soupes et sauces en quelques secondes.", ar: "عصائر وحساء وصلصات في ثوانٍ." },
    ],
    fr: {
      name: "Pour maman",
      title: "Offrir un appareil à sa mère",
      metaTitle: "Cadeau pour maman au Maroc : idées d'électroménager",
      metaDescription: "Quoi offrir à sa mère au Maroc quand on vit loin ? Machine à laver, pétrin, friteuse sans huile, blender : des idées concrètes, livrées chez elle avec votre carte.",
      intro: "Le meilleur cadeau est souvent celui qui lui rend du temps chaque jour. Regardez ce qu'elle fait encore à la main.",
      body: [
        "Demandez discrètement à quelqu'un sur place ce qui fatigue à la maison : la machine qui fuit, le pétrissage du vendredi, la friture. Ensuite, choisissez la taille selon le nombre de personnes qui vivent avec elle.",
        "Écrivez-lui quelques mots sur la carte : ils arrivent avec le colis.",
      ],
    },
    ar: {
      name: "للأم",
      title: "إهداء جهاز للأم",
      metaTitle: "هدية للأم في المغرب: أفكار أجهزة كهرومنزلية",
      metaDescription: "ماذا تهدي لأمك في المغرب وأنت بعيد؟ غسالة، عجانة، قلاية هوائية، خلاط: أفكار عملية تُوصل إلى بيتها مع بطاقتك.",
      intro: "أجمل هدية غالباً هي التي تعيد إليها وقتها كل يوم. انظر إلى ما لا تزال تفعله بيدها.",
      body: [
        "اسأل بلطف أحداً قريباً منها عما يتعبها في البيت: غسالة تسرب الماء، عجين يوم الجمعة، القلي. ثم اختر الحجم حسب عدد من يعيشون معها.",
        "اكتب لها كلمات على البطاقة، فهي تصل مع الطرد.",
      ],
    },
  },
  {
    slug: "pour-papa",
    kind: "recipient",
    relationship: "PAPA",
    picks: [
      { category: "televiseurs", fr: "Un écran à la bonne taille pour le salon, les matchs et les informations.", ar: "شاشة بالحجم المناسب للصالون والمباريات والأخبار." },
      { category: "climatiseurs", fr: "Une pièce fraîche l'été, et chaude l'hiver avec un modèle réversible.", ar: "غرفة باردة في الصيف، ودافئة في الشتاء مع المكيف العاكس." },
      { category: "cafe-boissons", fr: "Le café du matin, ou une fontaine d'eau fraîche et chaude pour le thé.", ar: "قهوة الصباح، أو موزع ماء بارد وساخن للشاي." },
      { category: "chauffages", fr: "Une chaleur douce pour les soirées d'hiver.", ar: "دفء هادئ لأمسيات الشتاء." },
    ],
    fr: {
      name: "Pour papa",
      title: "Offrir un appareil à son père",
      metaTitle: "Cadeau pour papa au Maroc : idées d'électroménager",
      metaDescription: "Un téléviseur pour le salon, un climatiseur, une machine à café ou un chauffage : des idées de cadeau pour son père au Maroc, livrées chez lui.",
      intro: "Pensez au fauteuil où il passe ses soirées et à la saison qui arrive.",
      body: [
        "Pour un téléviseur, mesurez la distance du canapé au mur : chaque fiche indique la distance conseillée. Pour un climatiseur, comptez la surface de la pièce.",
      ],
    },
    ar: {
      name: "للأب",
      title: "إهداء جهاز للأب",
      metaTitle: "هدية للأب في المغرب: أفكار أجهزة كهرومنزلية",
      metaDescription: "تلفاز للصالون، مكيف، آلة قهوة أو مدفأة: أفكار هدايا لأبيك في المغرب تُوصل إلى بيته.",
      intro: "فكّر في الكرسي الذي يقضي فيه أمسياته وفي الفصل القادم.",
      body: ["للتلفاز، قس المسافة من الأريكة إلى الحائط، فكل صفحة تذكر المسافة المناسبة. وللمكيف، احسب مساحة الغرفة."],
    },
  },
  {
    slug: "pour-les-parents",
    kind: "recipient",
    relationship: "PARENTS",
    picks: [
      { category: "refrigerateurs", fr: "L'appareil qui tourne jour et nuit : un modèle à la taille du foyer.", ar: "الجهاز الذي يشتغل ليل نهار: نموذج بحجم الأسرة." },
      { category: "machines-a-laver", fr: "Une machine automatique, ou semi-automatique si l'eau courante manque.", ar: "غسالة أوتوماتيكية، أو نصف أوتوماتيكية إذا كان الماء الجاري غير متوفر." },
      { category: "chauffe-eau", fr: "L'eau chaude sans attendre, posée par un professionnel.", ar: "ماء ساخن دون انتظار، يركبه مختص." },
      { category: "climatiseurs", fr: "Des étés plus doux pour toute la maison.", ar: "صيف ألطف للبيت كله." },
    ],
    fr: {
      name: "Pour les parents",
      title: "Offrir un appareil à ses parents",
      metaTitle: "Cadeau pour ses parents au Maroc : électroménager livré chez eux",
      metaDescription: "Réfrigérateur, machine à laver, chauffe-eau ou climatiseur : offrir à ses parents au Maroc un appareil qui sert toute la maison, livré chez eux.",
      intro: "Un appareil pour toute la maison, que les deux utiliseront tous les jours.",
      body: [
        "Ce sont souvent les gros appareils qui comptent le plus et que l'on remet à plus tard. Plusieurs frères et sœurs peuvent aussi se partager un cadeau : l'un commande, les autres le remboursent entre vous.",
      ],
    },
    ar: {
      name: "للوالدين",
      title: "إهداء جهاز للوالدين",
      metaTitle: "هدية للوالدين في المغرب: أجهزة تُوصل إلى بيتهم",
      metaDescription: "ثلاجة، غسالة، سخان ماء أو مكيف: أهدِ والديك في المغرب جهازاً يخدم البيت كله ويُوصل إليهم.",
      intro: "جهاز للبيت كله، يستعمله الاثنان كل يوم.",
      body: ["غالباً ما تكون الأجهزة الكبيرة هي الأهم وهي التي تؤجل. ويمكن للإخوة أيضاً أن يتقاسموا هدية واحدة: يطلبها أحدهم ويتقاسمون الثمن بينهم."],
    },
  },
  {
    slug: "pour-frere-ou-soeur",
    kind: "recipient",
    relationship: "FRATRIE",
    picks: [
      { category: "micro-ondes", fr: "Réchauffer et décongeler vite, pour qui travaille tard.", ar: "تسخين وإذابة الثلج بسرعة، لمن يعمل إلى وقت متأخر." },
      { category: "paninis-grills", fr: "Le dîner rapide ou les brochettes entre amis.", ar: "عشاء سريع أو قطبان مع الأصدقاء." },
      { category: "menage", fr: "Un aspirateur ou un fer à repasser pour un premier logement.", ar: "مكنسة كهربائية أو مكواة لأول سكن." },
      { category: "ventilateurs", fr: "Un ventilateur pour la chambre quand l'été arrive.", ar: "مروحة للغرفة عند قدوم الصيف." },
    ],
    fr: {
      name: "Pour un frère ou une sœur",
      title: "Offrir un appareil à son frère ou sa sœur",
      metaTitle: "Cadeau pour son frère ou sa sœur au Maroc : petits appareils",
      metaDescription: "Micro-ondes, panini, aspirateur, ventilateur : des idées de cadeau pour un frère ou une sœur au Maroc, étudiant ou dans son premier logement.",
      intro: "Étudiant, jeune marié ou dans son premier appartement : un petit appareil qui sert tous les jours.",
      body: ["Si vous offrez pour un déménagement ou un mariage, regardez aussi les idées par occasion."],
    },
    ar: {
      name: "للأخ أو الأخت",
      title: "إهداء جهاز للأخ أو الأخت",
      metaTitle: "هدية للأخ أو الأخت في المغرب: أجهزة صغيرة",
      metaDescription: "ميكروويف، آلة بانيني، مكنسة، مروحة: أفكار هدايا لأخيك أو أختك في المغرب، طالباً أو في أول سكن.",
      intro: "طالب، أو حديث الزواج، أو في أول شقة: جهاز صغير يخدم كل يوم.",
      body: ["إذا كانت الهدية لانتقال أو زواج، انظر أيضاً إلى الأفكار حسب المناسبة."],
    },
  },
  {
    slug: "fete-des-meres",
    kind: "occasion",
    relationship: "MAMAN",
    picks: [
      { category: "robots-cuisine", fr: "Pétrin, blender, moulin : ce qui allège la cuisine de tous les jours.", ar: "عجانة، خلاط، مطحنة: ما يخفف أعمال المطبخ اليومية." },
      { category: "friteuses-sans-huile", fr: "Une friteuse à air chaud, pour cuisiner plus léger.", ar: "قلاية هوائية لطبخ أخف." },
      { category: "cafe-boissons", fr: "Une cafetière ou un presse-agrumes pour le petit-déjeuner.", ar: "آلة قهوة أو عصارة لوجبة الفطور." },
      { category: "menage", fr: "Un aspirateur sans fil, plus vite passé.", ar: "مكنسة بدون سلك، أسرع في الاستعمال." },
    ],
    fr: {
      name: "Fête des mères",
      title: "Fête des mères : un cadeau livré chez maman",
      metaTitle: "Fête des mères au Maroc : cadeau électroménager livré chez maman",
      metaDescription: "Pour la fête des mères, offrez à votre maman au Maroc un appareil de cuisine ou de ménage, livré chez elle avec votre carte, même si vous êtes loin.",
      intro: "Être loin le jour de la fête des mères, c'est fréquent. Le cadeau peut arriver à sa porte avec vos mots.",
      body: ["Commandez quelques jours à l'avance : nous confirmons la date de livraison par téléphone avant d'expédier."],
    },
    ar: {
      name: "عيد الأم",
      title: "عيد الأم: هدية تصل إلى بيت أمك",
      metaTitle: "عيد الأم في المغرب: هدية كهرومنزلية تُوصل إلى أمك",
      metaDescription: "في عيد الأم، أهدِ أمك في المغرب جهازاً للمطبخ أو للتنظيف يُوصل إلى بيتها مع بطاقتك، حتى وأنت بعيد.",
      intro: "كثيراً ما نكون بعيدين يوم عيد الأم، لكن الهدية يمكن أن تصل إلى بابها مع كلماتك.",
      body: ["اطلب قبل أيام: نؤكد تاريخ التوصيل بالهاتف قبل الإرسال."],
    },
  },
  {
    slug: "aid",
    kind: "occasion",
    picks: [
      { category: "congelateurs", fr: "Un congélateur coffre pour garder la viande du mouton.", ar: "مجمد صندوقي لحفظ لحم الأضحية." },
      { category: "refrigerateurs", fr: "Plus de place au froid quand toute la famille se réunit.", ar: "مكان أكبر في التبريد عندما تجتمع العائلة." },
      { category: "petrins-machines-a-pates", fr: "Pour les gâteaux et le pain des jours de fête.", ar: "لحلويات وخبز أيام العيد." },
      { category: "moulins-hachoirs", fr: "Un hachoir pour la viande et un moulin pour les épices.", ar: "مفرمة للحم ومطحنة للتوابل." },
    ],
    fr: {
      name: "Aïd",
      title: "Offrir pour l'Aïd",
      metaTitle: "Cadeau pour l'Aïd au Maroc : congélateur, réfrigérateur, pétrin",
      metaDescription: "Pour l'Aïd, offrez à votre famille au Maroc un congélateur, un réfrigérateur plus grand ou un pétrin pour les gâteaux, livré chez elle avant la fête.",
      intro: "À l'Aïd, la maison se remplit : de la viande à garder, des gâteaux à préparer, du monde à table.",
      body: ["Pour l'Aïd al-Adha, un congélateur de 105 à 140 litres garde la viande des semaines. Pour l'Aïd al-Fitr, le pétrin et le four servent aux gâteaux. Commandez tôt pour être livré avant la fête."],
    },
    ar: {
      name: "العيد",
      title: "هدية العيد",
      metaTitle: "هدية العيد في المغرب: مجمد، ثلاجة، عجانة",
      metaDescription: "في العيد، أهدِ عائلتك في المغرب مجمداً أو ثلاجة أكبر أو عجانة للحلويات، تُوصل إلى بيتهم قبل العيد.",
      intro: "في العيد يمتلئ البيت: لحم يُحفظ، وحلويات تُحضر، وضيوف حول المائدة.",
      body: ["لعيد الأضحى، مجمد من 105 إلى 140 لتراً يحفظ اللحم لأسابيع. ولعيد الفطر، تخدم العجانة والفرن تحضير الحلويات. اطلب مبكراً ليصل قبل العيد."],
    },
  },
  {
    slug: "mariage",
    kind: "occasion",
    relationship: "FRATRIE",
    picks: [
      { category: "refrigerateurs", fr: "Le premier gros achat d'un couple.", ar: "أول شراء كبير للزوجين." },
      { category: "machines-a-laver", fr: "Une machine de 7 à 8 kg suffit pour deux.", ar: "غسالة من 7 إلى 8 كيلوغرامات تكفي لشخصين." },
      { category: "televiseurs", fr: "Le téléviseur du nouveau salon.", ar: "تلفاز الصالون الجديد." },
      { category: "fours", fr: "Un four pour recevoir les premiers invités.", ar: "فرن لاستقبال أول الضيوف." },
    ],
    fr: {
      name: "Mariage",
      title: "Offrir pour un mariage",
      metaTitle: "Cadeau de mariage au Maroc : électroménager livré aux mariés",
      metaDescription: "Réfrigérateur, machine à laver, téléviseur, four : offrir un appareil aux jeunes mariés au Maroc, livré à leur nouvelle adresse avec votre carte.",
      intro: "Un appareil utile dans la nouvelle maison vaut souvent mieux qu'un objet de plus.",
      body: ["Demandez aux mariés ce qui leur manque encore, pour ne pas offrir deux fois la même chose. Le colis peut être livré à leur nouvelle adresse ou chez leurs parents."],
    },
    ar: {
      name: "الزواج",
      title: "هدية الزواج",
      metaTitle: "هدية الزواج في المغرب: أجهزة تُوصل إلى العروسين",
      metaDescription: "ثلاجة، غسالة، تلفاز، فرن: أهدِ العروسين في المغرب جهازاً يُوصل إلى عنوانهما الجديد مع بطاقتك.",
      intro: "جهاز مفيد في البيت الجديد غالباً أفضل من غرض إضافي.",
      body: ["اسأل العروسين عما ينقصهما حتى لا تتكرر الهدية. يمكن توصيل الطرد إلى عنوانهما الجديد أو إلى بيت والديهما."],
    },
  },
  {
    slug: "demenagement",
    kind: "occasion",
    picks: [
      { category: "plaques-de-cuisson", fr: "De quoi cuisiner dès le premier soir.", ar: "ما يلزم للطبخ من أول ليلة." },
      { category: "refrigerateurs", fr: "Un réfrigérateur à poser, qui suivra au prochain déménagement.", ar: "ثلاجة توضع مباشرة، تنتقل معهم في المرة القادمة." },
      { category: "chauffe-eau", fr: "L'eau chaude dans le nouveau logement.", ar: "الماء الساخن في السكن الجديد." },
      { category: "machines-a-laver", fr: "Le linge propre sans aller chez quelqu'un.", ar: "ملابس نظيفة دون الذهاب عند أحد." },
    ],
    fr: {
      name: "Déménagement",
      title: "Offrir pour un déménagement",
      metaTitle: "Cadeau de crémaillère au Maroc : électroménager pour un nouveau logement",
      metaDescription: "Plaque de cuisson, réfrigérateur, chauffe-eau, machine à laver : offrir l'essentiel à un proche qui emménage au Maroc, livré à sa nouvelle adresse.",
      intro: "Dans un nouveau logement, il manque toujours l'essentiel les premières semaines.",
      body: ["En location, préférez les modèles à poser plutôt qu'encastrables : ils partent avec lui au prochain déménagement."],
    },
    ar: {
      name: "الانتقال إلى بيت جديد",
      title: "هدية الانتقال إلى بيت جديد",
      metaTitle: "هدية البيت الجديد في المغرب: أجهزة لسكن جديد",
      metaDescription: "موقد، ثلاجة، سخان ماء، غسالة: أهدِ قريبك الذي ينتقل إلى بيت جديد في المغرب الضروريات، تُوصل إلى عنوانه الجديد.",
      intro: "في السكن الجديد ينقص دائماً الضروري في الأسابيع الأولى.",
      body: ["في الكراء، اختر النماذج التي توضع مباشرة بدل المدمجة، فهي تنتقل معه في المرة القادمة."],
    },
  },
  {
    slug: "retour-au-bled",
    kind: "occasion",
    picks: [
      { category: "climatiseurs", fr: "Pour que la maison reste fraîche quand toute la famille est là en été.", ar: "ليبقى البيت بارداً عندما تجتمع العائلة كلها في الصيف." },
      { category: "ventilateurs", fr: "Un ventilateur ou un rafraîchisseur par chambre.", ar: "مروحة أو مبرد هواء لكل غرفة." },
      { category: "congelateurs", fr: "De la place pour les courses d'un mois de vacances.", ar: "مكان لمشتريات شهر من العطلة." },
      { category: "televiseurs", fr: "Un écran pour les soirées en famille.", ar: "شاشة لسهرات العائلة." },
    ],
    fr: {
      name: "Retour au bled",
      title: "Préparer la maison avant de rentrer l'été",
      metaTitle: "Retour au bled : équiper la maison familiale avant l'été",
      metaDescription: "Avant de rentrer au Maroc pour l'été, faites livrer à la maison familiale un climatiseur, un ventilateur, un congélateur ou un téléviseur, commandé depuis l'étranger.",
      intro: "Commandez depuis l'étranger, et l'appareil est déjà installé chez vos parents quand vous arrivez.",
      body: ["Un climatiseur mural demande une pose par un technicien : prévoyez de commander quelques semaines avant votre arrivée. Les ventilateurs et rafraîchisseurs se branchent tout de suite."],
    },
    ar: {
      name: "العودة إلى البلاد",
      title: "جهّز البيت قبل العودة في الصيف",
      metaTitle: "العودة إلى البلاد: جهّز بيت العائلة قبل الصيف",
      metaDescription: "قبل العودة إلى المغرب في الصيف، اطلب من الخارج مكيفاً أو مروحة أو مجمداً أو تلفازاً يُوصل إلى بيت العائلة.",
      intro: "اطلب من الخارج، ويكون الجهاز في بيت والديك عند وصولك.",
      body: ["المكيف الحائطي يحتاج إلى تركيب من تقني، فاطلبه قبل وصولك ببضعة أسابيع. أما المراوح ومبردات الهواء فتُشغل مباشرة."],
    },
  },
];

export const giftGuide = (slug: string) => GIFT_GUIDES.find((g) => g.slug === slug) ?? null;
