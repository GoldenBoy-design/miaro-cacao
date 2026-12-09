const products = [
  {
    id: 'tostado-sin-pelar',
    variants: [[1000, 3000], [5000, 15000], [10000, 30000]],
    es: ['Cacao tostado sin pelar', 'Grano entero tostado que conserva su cáscara natural.', 'Puedes pelarlo antes de molerlo o separar la cáscara para preparar una infusión aromática. Tostado artesanalmente en pequeños lotes para resaltar notas profundas de cacao fino.'],
    en: ['Whole Roasted Cacao Beans', 'Single-origin roasted Peruvian cacao beans with intact husks.', 'Peel before grinding into craft chocolate or steep the shells as cacao husk tea. Small-batch roasted in Chanchamayo to preserve fine-aroma notes.']
  },
  {
    id: 'nibs',
    variants: [[50, 500], [250, 1200], [500, 2200], [1000, 3800], [5000, 19000]],
    es: ['Nibs de cacao', 'Trozos crujientes de cacao 100 % puro y tostado.', 'Ideales sobre yogur, avena, bowls de fruta o en repostería artesanal. Ricos en antioxidantes, magnesio y sabor intenso sin azúcar añadida.'],
    en: ['Peruvian Cacao Nibs', 'Crunchy, 100% pure roasted single-origin cacao nibs.', 'Top yogurt, smoothie bowls, and oats, or fold into artisan bakes. Naturally packed with flavanols, magnesium, and bold unsweetened flavor.']
  },
  {
    id: 'pasta',
    variants: [[100, 800], [200, 1400]],
    es: ['Pasta de cacao 100 %', 'Cacao puro molido en táper, grado ceremonial, listo para derretir.', 'Derrite a fuego lento para preparar chocolate caliente espeso y aromático, cacao ceremonial o repostería fina sin aditivos ni azúcares.'],
    en: ['100% Ceremonial Cacao Paste', 'Pure stone-ground Peruvian cacao paste, zero additives.', 'Gently melt for ceremonial cacao drinks, rich artisan hot chocolate, or gourmet pastry. Unsweetened, single-origin Chanchamayo cacao.']
  },
  {
    id: 'cascarilla',
    variants: [[500, 500], [1000, 800]],
    es: ['Cascarilla de cacao', 'Cáscara tostada natural para infusiones con aroma a chocolate.', 'Infusiona en agua caliente 5 a 8 minutos y cuela. Bebida reconfortante, ligera, rica en teobromina y libre de azúcar.'],
    en: ['Roasted Cacao Husks (Tea)', 'Aromatic roasted cacao shells for zero-waste herbal infusions.', 'Steep in hot water for 5–8 minutes and strain. Naturally chocolate-scented, rich in gentle theobromine and antioxidants, with zero sugar.']
  }
];

const gallery = [
  { image: 'miaro-portada', es: 'Cacao artesanal de Chanchamayo', en: 'Artisan Cacao from Chanchamayo, Peru' },
  { image: 'arbol', es: 'Mazorcas frescas en el árbol', en: 'Fresh Cacao Pods on the Tree' },
  { image: 'mazorcas', es: 'Cosecha seleccionada en Anapiari', en: 'Hand-Harvested Pods in Anapiari' },
  { image: 'secado', es: 'Fermentación y secado solar natural', en: 'Natural Fermentation & Sun Drying' },
  { image: 'grano-seco', es: 'Grano seco de aroma fino', en: 'Fine-Aroma Dried Peruvian Beans' },
  { image: 'tostado-pelado', es: 'Tostado artesanal en pequeños lotes', en: 'Small-Batch Artisan Roasting' },
  { image: 'nibs', es: 'Nibs crujientes 100 % puro cacao', en: '100% Pure Roasted Cacao Nibs' },
  { image: 'taza', es: 'Del grano a una taza intensa', en: 'From Peruvian Bean to Rich Cup' }
];

const cacaoVideos = {
  es: [
    {
      id: 'gLsxIWUPQwo',
      tag: 'Tutorial · Pasta 100 %',
      title: 'Cómo preparar chocolate caliente con pasta de cacao',
      summary: 'Aprende a derretir y batir la pasta de cacao puro para lograr una taza cremosa, aromática y auténtica.'
    },
    {
      id: 'jFg7PX9o76Y',
      tag: 'Infusión · Cascarilla',
      title: 'Usos y beneficios de la cascarilla de cacao',
      summary: 'Descubre cómo funciona la cáscara del cacao tostado y cómo infusionarla en casa paso a paso.'
    },
    {
      id: 'mXwUyAmOTCg',
      tag: 'Salud · Cacao Puro',
      title: '10 beneficios del cacao 100 % puro para la salud',
      summary: 'Antioxidantes, magnesio, energía natural y bienestar: por qué el cacao puro es un superalimento.'
    }
  ],
  en: [
    {
      id: 'Z6dseUF1OqM',
      tag: 'Tutorial · Ceremonial Cacao',
      title: 'How to Prepare Rich Ceremonial Hot Cacao',
      summary: 'Step-by-step guide to melting pure 100% cacao paste into a velvety, antioxidant-rich cup.'
    },
    {
      id: '1x9gK4Kpb3o',
      tag: 'Infusion · Cacao Husks',
      title: 'Cacao Husk Tea: How It Works & Health Benefits',
      summary: 'Explore the benefits of roasted cacao shells and how to brew an aromatic, sugar-free chocolate tea.'
    },
    {
      id: 'lmPa-wzzp9I',
      tag: 'Wellness · Pure Cacao',
      title: 'Science-Backed Health Benefits of Pure Cacao',
      summary: 'How natural cacao flavanols, magnesium, and theobromine support heart health, mood, and focus.'
    }
  ]
};

const journal = [
  {
    es: ['Chocolate caliente con pasta de cacao', 'Una bebida de cacao intenso que puedes endulzar a tu gusto.', 'Calienta 250 ml de leche o bebida vegetal sin dejar que hierva a borbotones. Agrega 20 a 30 g de pasta de cacao picada y bate a fuego bajo hasta disolverla por completo.', 'Sirve caliente y espumoso. Si lo prefieres, añade canela, clavo de olor o endulza al gusto.'],
    en: ['Ceremonial Hot Chocolate with 100% Cacao Paste', 'A velvety, rich cacao drink sweetened naturally to taste.', 'Gently warm 250 ml of milk or oat/almond milk. Add 25 g of finely chopped 100% cacao paste and whisk over low heat until frothy and smooth.', 'Serve warm. Finish with cinnamon, a pinch of sea salt, or raw honey if desired.']
  },
  {
    es: ['Qué hacer con los nibs de cacao', 'Tres formas de sumar textura, antioxidantes y sabor a tu cocina.', 'Añade una cucharadita de nibs sobre yogur con fruta o avena, incorpóralos a la masa de galletas y brownies, o mézclalos con frutos secos para un snack natural.', 'Pruébalos primero solos: su toque amargo combina de maravilla con plátano maduro, miel o dátiles.'],
    en: ['How to Use Peruvian Cacao Nibs', 'Three effortless ways to add crunch and antioxidants.', 'Sprinkle a spoonful over yogurt bowls, smoothie bowls, or oats; fold into cookie and brownie batter; or pair with roasted nuts for clean energy.', 'Try them straight first—their deep cocoa notes pair naturally with banana, maple, or dates.']
  },
  {
    es: ['Cómo preparar cascarilla de cacao', 'Una infusión aromática con el sabor del cacao tostado y cero azúcar.', 'Agrega una cucharada colmada de cascarilla a una taza de agua recién hervida. Deja reposar entre 5 y 8 minutos según la intensidad que prefieras.', 'Cuela y disfruta caliente, o déjala enfriar para tomarla con hielo y una rodaja de naranja.'],
    en: ['How to Brew Cacao Husk Tea', 'A fragrant, zero-sugar herbal infusion with chocolate notes.', 'Steep one heaping tablespoon of roasted cacao husks in freshly boiled water for 5 to 8 minutes depending on desired strength.', 'Strain and sip warm, or chill over ice with a twist of orange peel.']
  }
];

const faq = {
  es: [
    ['¿Cuál es la diferencia entre el cacao pelado y el sin pelar?', 'El cacao pelado ya tiene la cáscara retirada y está listo para moler. El sin pelar conserva su cubierta protectora natural, que puedes separar para preparar infusiones de cascarilla.'],
    ['¿Qué formato recomiendan para preparar chocolate caliente?', 'La pasta de cacao 100 % se derrite suavemente en leche o bebida vegetal y da un cuerpo cremoso e intenso. También puedes moler el grano tostado en casa.'],
    ['¿Cómo realizo mi pedido y entrega en Lima o provincias?', 'En Lima, ingresa tu distrito y dirección, coloca tu pin en el mapa para ver el costo exacto de envío y completa tu pago. Para provincias enviamos por Shalom con coordinación directa por WhatsApp.'],
    ['¿Realizan exportación o ventas al por mayor a Estados Unidos y Norteamérica?', 'Sí. Trabajamos envíos mayoristas y exportación directa desde Chanchamayo (grano tostado, nibs, pasta 100 % y cascarilla) para chocolaterías, tostadores y tiendas saludables en EE. UU. y Canadá. Escríbenos desde la sección Exportación.']
  ],
  en: [
    ['What is the difference between peeled and whole unpeeled cacao?', 'Peeled beans have had their husks removed and are ready to grind. Whole unpeeled beans keep their protective shells, which you can separate and brew as cacao husk tea.'],
    ['Which format is best for ceremonial cacao or hot chocolate?', 'Our 100% pure cacao paste melts effortlessly into warm water or plant milk for a velvety, full-bodied ceremonial cup with zero additives.'],
    ['Do you ship wholesale or export Peruvian cacao to the USA and Canada?', 'Yes. Miaro exports single-origin Chanchamayo cacao (roasted beans, nibs, 100% ceremonial cacao paste, and husks) directly to specialty chocolatiers, coffee roasters, and wellness brands across North America. Contact us via WhatsApp or email for wholesale specs and sample kits.'],
    ['How do local orders in Peru work?', 'In Lima, enter your district and address, drop your pin on the map for instant delivery pricing, and complete checkout. Orders outside Lima ship nationwide via Shalom.']
  ]
};
