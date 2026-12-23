/** What a product card or row shows, whichever list the product came from. */
export type ProductFacts = {
  name: string;
  detail: string | null;
  image: string | null;
  price: number;
  /** The MRP, only when it is above the price. */
  marked: number | null;
  off: number | null;
  rxRequired: boolean;
};
