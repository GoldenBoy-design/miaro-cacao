const products = [
  {
    id: 'tostado-sin-pelar',
    variants: [[1000, 3000], [5000, 15000], [10000, 30000]],
    es: ['Cacao tostado sin pelar', 'Grano entero tostado que conserva su cáscara.', 'Puedes pelarlo antes de molerlo o separar la cáscara para preparar una infusión. El grano tiene el aroma y el sabor intenso del tostado.'],
    en: ['Unpeeled roasted cacao', 'Whole roasted beans with their husks intact.', 'Peel the beans before grinding or set the husks aside for an infusion. Roasting brings out the beans’ rich aroma and flavor.']
  },
  {
    id: 'nibs',
    variants: [[50, 500], [250, 1200], [500, 2200], [1000, 3800], [5000, 19000]],
    es: ['Nibs de cacao', 'Trozos crujientes de cacao tostado.', 'Pruébalos sobre yogur, fruta o avena, o mézclalos con la masa de galletas. Tienen un sabor intenso y ligeramente amargo.'],
    en: ['Cacao nibs', 'Crunchy pieces of roasted cacao.', 'Sprinkle them on yogurt, fruit, or oats, or mix them into cookie dough. Nibs have a deep, slightly bitter flavor.']
  },
  {
    id: 'pasta',
    variants: [[100, 800], [200, 1400]],
    es: ['Pasta de cacao 100 %', 'Cacao molido para derretir o mezclar.', 'Derrite la pasta a fuego bajo para preparar chocolate caliente. También puedes incorporarla a mezclas de repostería.'],
    en: ['100% cacao paste', 'Ground cacao to melt or mix into recipes.', 'Melt the paste over low heat for hot chocolate. It also works in baking mixtures.']
  },
  {
    id: 'cascarilla',
    variants: [[500, 500], [1000, 800]],
    es: ['Cascarilla de cacao', 'Cáscara tostada para preparar infusiones.', 'Déjala reposar en agua caliente y cuela antes de servir. Puedes tomar la infusión sola o agregarle un toque de canela.'],
    en: ['Cacao husks', 'Roasted shells for steeping.', 'Steep the husks in hot water and strain before serving. Enjoy the infusion on its own or add a little cinnamon.']
  }
];

const gallery = [
  { image: 'arbol', es: 'Mazorcas en el árbol', en: 'Pods on the tree' },
  { image: 'secado', es: 'Granos al secado', en: 'Beans drying' },
  { image: 'taza', es: 'Cacao en la taza', en: 'Cacao in the cup' }
];

const journal = [
  {
    es: ['Chocolate caliente con pasta de cacao', 'Una bebida de cacao intenso que puedes endulzar a tu gusto.', 'Calienta 250 ml de leche o bebida vegetal. Agrega 20 g de pasta de cacao picada y bate a fuego bajo hasta disolverla.', 'Sirve caliente. Si lo prefieres, añade canela o endulza al gusto.'],
    en: ['Hot chocolate with cacao paste', 'A rich cacao drink you can sweeten to taste.', 'Heat 250 ml of milk or a plant-based drink. Add 20 g of chopped cacao paste and whisk over low heat until it dissolves.', 'Serve hot. Add cinnamon or sweeten to taste if you like.']
  },
  {
    es: ['Qué hacer con los nibs de cacao', 'Tres formas de sumar textura y sabor a tu cocina.', 'Añade una cucharadita de nibs sobre yogur con fruta, incorpóralos a la masa de galletas o mézclalos con frutos secos para una merienda.', 'Pruébalos primero solos. Su amargor combina bien con plátano maduro o dátiles.'],
    en: ['What to do with cacao nibs', 'Three ways to add texture and flavor in the kitchen.', 'Sprinkle a teaspoon of nibs on yogurt and fruit, fold them into cookie dough, or mix them with nuts for a snack.', 'Taste them on their own first. Their bitterness pairs well with ripe banana or dates.']
  },
  {
    es: ['Cómo preparar cascarilla de cacao', 'Una infusión con el aroma del cacao tostado.', 'Agrega una cucharada de cascarilla a una taza de agua caliente. Deja reposar entre cinco y ocho minutos, según la intensidad que prefieras.', 'Cuela y sirve. También puedes dejarla enfriar y tomarla con hielo.'],
    en: ['How to steep cacao husks', 'An infusion with the aroma of roasted cacao.', 'Add a tablespoon of husks to a cup of hot water. Steep for five to eight minutes, depending on how strong you like it.', 'Strain and serve. You can also let it cool and pour it over ice.']
  }
];

const faq = {
  es: [
    ['¿Cuál es la diferencia entre el cacao pelado y el sin pelar?', 'El cacao pelado ya tiene la cáscara retirada. El sin pelar conserva la cubierta, que puedes separar para una infusión.'],
    ['¿Qué formato puedo usar para chocolate caliente?', 'La pasta se derrite en leche o bebida vegetal y da cuerpo a la taza. El cacao en polvo también funciona y se puede mezclar primero con un poco de líquido tibio.'],
    ['¿Cómo pago y coordino mi entrega?', 'Revisa tu carrito y envía el pedido a Miaro por WhatsApp. Te confirmaremos el importe y los datos de pago por Yape o Plin. En Lima, cuando confirmemos el pago, recibirás el enlace para solicitar una entrega desde el día siguiente. Para provincias coordinamos el envío por Shalom.']
  ],
  en: [
    ['What is the difference between peeled and unpeeled cacao?', 'Peeled cacao has had its husk removed. Unpeeled beans keep their husks, which you can separate and steep.'],
    ['Which format works for hot chocolate?', 'Cacao paste melts in milk or plant-based drinks and makes a fuller-bodied cup. Cacao powder also works, especially if you mix it with a splash of warm liquid first.'],
    ['How do I pay and arrange delivery?', 'Review your cart and send the order to Miaro on WhatsApp. We will confirm the amount and the Yape or Plin payment details. For Lima, once we confirm payment, you will receive a link to request delivery from the next day. Orders outside Lima ship with Shalom.']
  ]
};
