import type { IPurchasableOffer } from './IPurchasableOffer';
import { Product } from './Product';
import { ProductTypeEnum } from './ProductTypeEnum';

/** The small picture on an offer's tile for what comes with it: a badge or chat style, or the ninja effect. */
export type OfferAddOn = 'badge' | 'ninja';

/** AIR ProductContainer `badge_add_on`: a badge or chat style beside other products, else a ninja effect beside one. */
export const getOfferAddOn = (offer: IPurchasableOffer): OfferAddOn | null => {
    const products = offer?.products ?? [];

    if (products.length > 1 && (offer.badgeCode || offer.chatStyleId)) return 'badge';

    const isNinja = products.some(
        (product) => product.productType === ProductTypeEnum.EFFECT && product.productClassId === Product.EFFECT_CLASSID_NINJA_DISAPPEAR
    );

    return products.length === 2 && isNinja ? 'ninja' : null;
};
