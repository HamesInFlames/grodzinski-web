/**
 * Price list for Grodzinski Bakery.
 *
 * SCOPE: Every item shown on the website menu and holiday pages (see
 * `menuDisplay.ts` — MENU_GROUPS and HOLIDAY_SECTIONS), with the same group,
 * section and item names and order, PLUS the extra holiday SKUs that exist in
 * the POS export but are not on the holiday pages (listed after each holiday's
 * site items). Jewish holidays only (client decision, 2026-05-19).
 *
 * SOURCE OF TRUTH: All prices come from `grodzinski_products.csv` at the repo
 * root (Square POS export). Where one menu item maps to several sized SKUs, the
 * price is "from $X" using the lowest SKU and the note lists the sizes. Where
 * the same product has different prices in two CSV groups, the lower is shown
 * as "from $X". Made-to-order items show "Custom"; items with no CSV match show
 * "Ask in store".
 *
 * To update prices, edit the CSV first, then mirror the change here.
 */

export interface PriceItem {
  name: string;
  /** Display price string, e.g. "$1.10", "from $3.50", "Custom". */
  price: string;
  /** Optional clarifying note shown under the item. */
  note?: string;
}

export interface PriceSection {
  heading: string;
  items: PriceItem[];
  /** Optional note shown under the section heading. */
  note?: string;
}

export interface PriceGroup {
  id: string;
  title: string;
  sections: PriceSection[];
}

export interface PriceHolidaySection {
  id: string;
  title: string;
  items: PriceItem[];
  note?: string;
}


export const PRICE_GROUPS: PriceGroup[] = [
  {
    id: 'breads',
    title: 'Breads',
    sections: [
      {
        heading: 'Bagels',
        note: 'Priced each. By the dozen from $13.20.',
        items: [
          { name: 'Plain', price: '$1.10' },
          { name: 'Multigrain', price: '$1.15' },
          { name: 'Sesame', price: '$1.10' },
          { name: 'Everything', price: '$1.10' },
          { name: 'Wholewheat', price: '$1.10' },
          { name: 'Mezonot', price: '$1.55' },
        ],
      },
      {
        heading: 'Breads',
        items: [
          { name: 'Wholewheat', price: '$5.75' },
          { name: 'White', price: '$5.75' },
          { name: 'Multigrain', price: '$7.55' },
          { name: 'Rye Plain', price: 'from $5.75', note: 'Small $5.75 · Large $7.55' },
          { name: 'Rye Kimmel', price: 'from $5.75', note: 'Small $5.75 · Large $7.55' },
          { name: 'Rye Marble', price: 'from $5.75', note: 'Small $5.75 · Large $7.55' },
          { name: 'Rye Pumpernickel', price: 'from $5.75', note: 'Small $5.75 · Large $7.55' },
          { name: 'French', price: '$5.75' },
          { name: 'Flatbread', price: 'from $4.00', note: 'Bag of 2 $4.00 · Box $7.00' },
        ],
      },
      {
        heading: 'Buns & Rolls',
        items: [
          { name: 'Hotdog Buns', price: 'from $1.00', note: '3" $1.00 · Regular $1.15' },
          { name: 'Rye Rolls', price: '$1.15' },
          { name: 'Hamburger Buns', price: 'from $1.15', note: 'Regular $1.15 · 3" $1.25 · Jumbo $1.25' },
          { name: 'Onion Packets & Buns', price: 'from $1.15', note: 'Onion buns $1.15 · Onion packets $1.35' },
          { name: 'Baguettes', price: 'from $3.50', note: 'Small $3.50 · Large $4.50' },
          { name: 'Slider Buns', price: '$0.55' },
          { name: 'Pretzel Buns & Demi Baguettes', price: 'from $1.55', note: 'Demi baguette $1.55 · Bun $1.60' },
        ],
      },
    ],
  },
  {
    id: 'challah-bilkas',
    title: 'Challahs & Bilkas',
    sections: [
      {
        heading: 'Challah',
        items: [
          { name: 'Square', price: '$7.99' },
          { name: 'Square Sesame', price: 'Ask in store' },
          { name: 'Egg', price: 'from $5.79', note: 'Small $5.79 · Large $7.99' },
          { name: 'Water', price: '$7.99' },
          { name: 'Whole Wheat', price: '$8.50' }, // POS rings whole wheat as Challah Multigrain / Large (see sync-prices.mjs)
          { name: 'Multigrain', price: 'from $6.50', note: 'Small $6.50 · Large $8.50' },
          { name: 'Sourdough', price: 'from $8.75', note: 'Friday $8.75 · Everyday $9.25' },
          { name: 'Raisin', price: 'Ask in store' },
          { name: 'Streusel', price: 'Ask in store' },
        ],
      },
      {
        heading: 'Bilkas',
        items: [
          { name: 'Egg', price: 'from $1.15', note: 'Cocktail $1.15 · Regular $1.65 · Long $1.99 · Square $2.45' },
          { name: 'Water', price: 'Ask in store' },
          { name: 'Whole Wheat', price: 'Ask in store' },
          { name: 'Multigrain', price: 'from $1.70', note: 'Regular $1.70 · Long $2.05 · Square $2.50' },
          { name: 'Sourdough', price: 'Ask in store' },
          { name: 'Raisin', price: 'Ask in store' },
          { name: 'Streusel', price: 'Ask in store' },
        ],
      },
    ],
  },
  {
    id: 'cakes-loaf',
    title: 'Cakes & Loaf',
    sections: [
      {
        heading: 'Cakes',
        note: 'Priced by size, from 5-inch. Larger rounds and slabs available.',
        items: [
          { name: 'Chocolate', price: 'from $25.00' },
          { name: 'Vanilla', price: 'from $25.00' },
          { name: 'Marble', price: 'from $25.00' },
          { name: 'Lemon', price: 'from $25.00' },
          { name: 'Red Velvet', price: 'from $25.00' },
          { name: 'Carrot', price: 'from $25.00' },
          { name: 'Strawberry Shortcake', price: 'from $28.00' },
          { name: 'Black Forest', price: 'from $28.00' },
          { name: 'Mocha', price: 'from $25.00' },
          { name: 'Chocolate Fudge', price: 'from $25.00' },
          { name: 'Caramel Crunch', price: 'from $28.00' },
          { name: 'Oreo', price: 'Custom' },
          { name: 'Napoleon', price: 'from $60.00', note: '1/4 slab $60 · 1/2 slab $80 · Full slab $130' },
          { name: 'Fruit Cake', price: 'Custom' },
          { name: 'Checkerboard', price: 'from $25.00' },
        ],
      },
      {
        heading: 'Loaf',
        items: [
          { name: 'Poppy Lemon', price: '$12.95' },
          { name: 'Orange', price: '$12.95' },
          { name: 'Apple', price: '$12.95' },
          { name: 'Cherry', price: '$12.95' },
          { name: 'Marble', price: '$12.95' },
          { name: 'Chocolate', price: '$12.95' },
          { name: 'Berry', price: '$12.95' },
        ],
      },
      {
        heading: 'Bundt Cake',
        items: [
          { name: 'Chocolate', price: 'from $17.99', note: 'Medium $17.99 · 10" $19.50 · Large $21.99' },
          { name: 'Apple', price: 'from $17.99', note: 'Medium $17.99 · 10" $19.50 · Large $21.99' },
          { name: 'Marble', price: 'from $17.99', note: 'Medium $17.99 · 10" $19.50 · Large $21.99' },
          { name: 'Mixed Berry', price: 'from $17.99', note: 'Medium $17.99 · 10" $19.50 · Large $21.99' },
          { name: 'Orange', price: 'from $17.99', note: 'Medium $17.99 · 10" $19.50 · Large $21.99' },
          { name: 'Lemon Poppy', price: 'from $17.99', note: 'Medium $17.99 · 10" $19.50 · Large $21.99' },
        ],
      },
      {
        heading: 'Desserts',
        items: [
          { name: 'Personal Desserts', price: 'Ask in store' },
          { name: 'Cake Pop', price: '$4.25' },
          { name: 'Cupcakes/Muffins', price: 'from $1.75', note: 'Small cupcake $1.75 · Small muffin $1.95 · Cupcake $3.75 · Muffin $3.50' },
        ],
      },
    ],
  },
  {
    id: 'cookies-sweets',
    title: 'Cookies & Sweets/Savories',
    sections: [
      {
        heading: 'Cookies',
        note: 'Assorted cookies $20.00 / lb.',
        items: [
          { name: 'Icing Cookies', price: '$2.75' },
          { name: 'Bow Ties / Nothings', price: '$4.50' },
        ],
      },
      {
        heading: 'Savories',
        items: [
          { name: 'Assorted Bourekas', price: 'from $3.25', note: 'Small $3.25 · Potato or mushroom $3.50 · Cheese $4.75' },
          { name: 'Assorted Cheese', price: 'from $3.25', note: 'Cheese sticks $3.25 · Round pastry $4.25 · Cheese pastry $4.75' },
          { name: 'Sandwiches', price: 'from $5.25' },
        ],
      },
      {
        heading: 'Sweets',
        items: [
          { name: 'Croissants', price: 'from $1.99', note: 'Small $1.99 · Medium $4.25' },
          { name: 'Pretzel', price: '$6.00' },
          { name: 'Turnovers', price: '$4.99' },
          { name: 'Apple Streusel', price: 'from $6.95', note: 'Small $6.95 · Full $12.95' },
          { name: 'Assorted Rugelach', price: 'from $1.75', note: 'Chocolate & cinnamon $1.75 · Jam $5.25' },
          { name: 'Poppy Horseshoe Rolls', price: '$4.99' },
          { name: 'Churros', price: '$1.25' },
          { name: 'Yogurt Parfait', price: '$5.75' },
        ],
      },
    ],
  },
  {
    id: 'danishes-babkas',
    title: 'Danishes & Babkas',
    sections: [
      {
        heading: 'Danishes',
        items: [
          { name: 'Chocolate Danish', price: 'from $2.80', note: 'Danish $2.80 · Filled danish/croissant $4.25' },
          { name: 'Icy Buns', price: '$13.99' },
          { name: 'Assorted Danish', price: 'from $2.80', note: 'Danish $2.80 · Berry/cherry $4.25 · Cheese $4.65' },
          { name: 'Bufolo Danish', price: '$4.25' },
          { name: 'Poppy Danish', price: 'from $2.80', note: 'Medium danish price' },
          { name: 'Conchas', price: 'Ask in store' },
        ],
      },
      {
        heading: 'Babka',
        items: [
          {
            name: 'Assorted',
            price: 'from $3.99',
            note: 'Personal $3.99 · Mini $4.99 · Round $12.99 · Chocolate loaf $13.79 · Crown $24.99',
          },
        ],
      },
    ],
  },
  {
    id: 'pies',
    title: 'Pies',
    sections: [
      {
        heading: 'Pies',
        items: [
          { name: 'Assorted', price: 'from $7.50', note: 'Small pie $7.50 · Fruit pie $21.00' },
          { name: 'Lemon Meringue', price: '$21.00', note: '9" $35.00' },
          { name: 'Fruit Tarts', price: 'from $7.95', note: '4" $7.95 · 7" flan $35.00 · 9" $50.00' },
        ],
      },
    ],
  },
];

const HOLIDAY_EXTRAS_NOTE = 'Includes extra in-store items not shown on the holiday page.';
const GIFT_BASKETS_NOTE = 'Gift basket $74.95 · Small gift basket $75.00 · Big basket $95.00';

export const PRICE_HOLIDAY_SECTIONS: PriceHolidaySection[] = [
  {
    id: 'rosh-sukkot-simchat',
    title: 'Rosh Hashanah / Sukkot / Simchat Torah',
    note: HOLIDAY_EXTRAS_NOTE,
    items: [
      { name: 'Round Challah', price: 'from $5.50', note: 'Small $5.50 · Large $7.95' },
      { name: 'Crown Challah', price: '$16.95' },
      { name: 'Honey Loaf', price: 'from $9.95', note: 'Small $9.95 · Large $15.50' },
      {
        name: 'Honey Bundt Cake',
        price: 'from $21.00',
        note: 'Medium $21.00 · Large $24.00 · 10" $26.00',
      },
      { name: 'Fancy Honey Cake', price: '$45.00' },
      { name: 'Gift Basket', price: '$74.95', note: 'Small gift basket $75.00 · Big basket $95.00' },
      { name: 'Gift Basket Square', price: 'Ask in store' },
      { name: 'Gift Basket Rectangle', price: 'Ask in store' },
      { name: 'Gift Plate', price: 'Ask in store' },
      { name: 'Honeycomb Gift Plate', price: 'Ask in store' },
      { name: 'Rectangle Cookie Box', price: 'from $24.95', note: 'Also $27.50 in the baskets range' },
      { name: 'Square Cookie Box', price: 'from $18.95', note: 'Also $21.00 in the baskets range' },
      { name: 'Sukkah House', price: '$65.00', note: 'Ginger house' },
      { name: 'Sukkot & Simchat Torah Cookies', price: '$3.50' },
      { name: 'Mini Sukkah', price: '$4.95' },
      { name: 'Honey Cake Slices & Slabs', price: 'from $5.95', note: 'Slice $5.95 · 1/4 slab $80 · 1/2 slab $110 · Full slab $225' },
      { name: 'Mixed Fruit Honey Cake', price: '$55.00' },
      { name: 'Mixed Fruit Puff Cake', price: '$50.00' },
      { name: 'Chocolate Mousse Cake', price: 'from $37.50', note: '7" $37.50 · 9" $60.00' },
      { name: 'Lady Finger Chocolate Cake', price: 'from $37.50', note: '7" $37.50 · 9" $60.00' },
      { name: 'Mixed Fruit Mousse Cake', price: 'from $45.00', note: '7" $45.00 · 9" $67.95' },
      { name: 'Seven Layer Cake (Long)', price: '$38.00' },
      { name: 'Apple Cupcakes', price: '$3.95' },
      { name: 'Bee Cookie', price: '$3.75' },
      { name: 'Honey Jar Cookie', price: '$4.20' },
      { name: 'Apple Cookies (Pack of 2)', price: '$5.00' },
      { name: 'Written Cookie', price: '$3.25' },
      { name: 'Printed Picture Cookie', price: '$4.25' },
      { name: '12" Chocolate Cookie', price: '$50.00' },
      { name: '12" Chocolate Chip Cookie Gram', price: '$45.00' },
      { name: '7" Graham Cookie', price: '$30.75' },
      { name: 'Cookie Kit', price: 'from $29.95', note: 'Also $37.50 in the baskets range' },
      { name: 'Mini Honey Jars', price: 'from $12.95', note: 'Also $14.95 in the baskets range' },
      { name: 'Large Plate', price: 'from $54.95', note: 'Also $59.95 in the baskets range' },
      { name: 'Small Plate', price: 'from $39.95', note: 'Also $44.95 in the baskets range' },
    ],
  },
  {
    id: 'yom-kippur',
    title: 'Yom Kippur',
    items: [
      { name: 'Crown Babka', price: '$24.99' },
      { name: 'Honey Loaf', price: 'from $9.95', note: 'Small $9.95 · Large $15.50' },
      {
        name: 'Honey Cake',
        price: 'from $5.95',
        note: 'Slice $5.95 · Bundt $21.00–$26.00 · 1/4 slab $80 · 1/2 slab $110 · Full slab $225',
      },
      { name: 'Gift Baskets', price: 'from $74.95', note: GIFT_BASKETS_NOTE },
      { name: 'Gift Cookie Boxes', price: 'from $18.95', note: 'Square $18.95 · Rectangle $24.95' },
    ],
  },
  {
    id: 'hanukkah',
    title: 'Hanukkah',
    note: HOLIDAY_EXTRAS_NOTE,
    items: [
      { name: 'Donuts 1 Sufganiyot', price: 'from $2.95', note: 'Jelly sufganiyot and iced donuts $2.95 · Specialty from $4.50' },
      { name: 'Donuts 2 Sufganiyot', price: 'from $2.95', note: 'Jelly sufganiyot and iced donuts $2.95 · Specialty from $4.50' },
      { name: 'Donuts 3 Sufganiyot', price: 'from $2.95', note: 'Jelly sufganiyot and iced donuts $2.95 · Specialty from $4.50' },
      { name: 'Donuts 4 Sufganiyot', price: 'from $2.95', note: 'Jelly sufganiyot and iced donuts $2.95 · Specialty from $4.50' },
      { name: 'Classic Jelly Sufganiyot', price: '$2.95' },
      { name: 'Specialty Sufganiyot', price: 'from $4.50', note: 'Boston cream $4.50 · Fancy $6.95' },
      { name: 'Cookie Boxes', price: 'from $10.50', note: 'Cookie box $10.50 · Gift boxes listed below' },
      { name: 'Latkes', price: '$3.50' },
      { name: 'Assorted Iced Donuts', price: '$2.95' },
      { name: 'Rectangle Gift Box', price: '$25.95' },
      { name: 'Square Gift Box', price: '$19.95' },
      { name: 'Chanukah Cookie Kit', price: 'from $27.96', note: 'Also $34.95' },
      { name: 'Chanukah Cookie Bite Cup', price: '$7.50' },
      { name: '4 Dreidel Pack', price: '$9.50' },
      { name: 'Dreidel / Menorah Cookie Pack', price: '$5.00' },
      { name: 'Large Dreidel / Menorah Cookie', price: '$3.50' },
      { name: 'Small Menorah / Dreidel Cookie', price: '$2.50' },
      { name: 'Chocolate & Sprinkle Menorah / Dreidel Cookie', price: '$1.95' },
      { name: 'Chanukah Written Cookie', price: '$3.25' },
      { name: 'Chanukah Printed Picture Cookie', price: '$4.25' },
    ],
  },
  {
    id: 'purim',
    title: 'Purim',
    note: HOLIDAY_EXTRAS_NOTE,
    items: [
      { name: 'Hamantaschen (Assorted Flavours)', price: 'from $1.95', note: 'Fancy $2.25 · Yeast $4.65' },
      { name: 'Mishloach Manot', price: 'from $7.80', note: 'Packs, bowls, baskets and kits listed below' },
      { name: 'Individually Packed Hamantaschen', price: '$2.20' },
      { name: 'Assorted Pack x4', price: '$7.80' },
      { name: 'Assorted Pack x6', price: '$11.70' },
      { name: 'Bag with Juice', price: 'from $10.00', note: 'Also $11.95' },
      { name: 'Small Bowl', price: 'from $18.50', note: 'Also $18.95' },
      { name: 'Medium Bowl', price: 'from $21.95', note: 'Also $27.50' },
      { name: 'Large Bowl', price: 'from $29.95', note: 'Also $37.50' },
      { name: 'Basket', price: '$45.00' },
      { name: 'Small Basket', price: '$49.00' },
      { name: 'Medium Basket', price: '$69.00' },
      { name: 'Big Basket', price: 'from $50.00', note: 'Also $95.00' },
      { name: 'Hamantaschen Kit', price: '$34.50' },
      { name: 'Purim Cookie Kit', price: '$35.00' },
      { name: 'Large Clown / Mask / Crown Cookie', price: '$4.25' },
      { name: 'Small Clown Cookie', price: '$2.95' },
      { name: 'Hand-Written Cookie (Square / Round / Star)', price: '$3.50' },
      { name: 'Printed Cookie', price: '$4.25' },
    ],
  },
  {
    id: 'shavuot',
    title: 'Shavuot',
    note: HOLIDAY_EXTRAS_NOTE,
    items: [
      {
        name: 'Assorted Cheesecake',
        price: 'from $5.25',
        note: 'Slice $5.25 · Mini loaf $12.00 · Loaf $25.00 · Round $50.00',
      },
      { name: 'Cheesecake with Toppings', price: 'from $16.00', note: 'Mini $16.00 · Loaf $30.00 · Round $55.00' },
      { name: 'Mixed Fruit Cheesecake', price: 'from $20.00', note: 'Mini $20.00 · Loaf $35.00 · Round $60.00' },
      { name: 'Torah Scroll Cookie', price: '$3.75' },
      { name: 'Printed Picture Cookie', price: '$4.25' },
    ],
  },
  {
    id: 'celebration',
    title: 'Celebration',
    items: [
      { name: 'Custom Holiday Cookies', price: 'Custom' },
      { name: 'Custom Holiday Cakes', price: 'Custom' },
    ],
  },
];
