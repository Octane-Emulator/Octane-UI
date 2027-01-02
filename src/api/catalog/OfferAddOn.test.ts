// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { Offer } from './Offer';
import { getOfferAddOn } from './OfferAddOn';
import { Product } from './Product';
import { ProductTypeEnum } from './ProductTypeEnum';

const product = (type: string, classId: number, extraParam = '') => new Product(type, classId, extraParam, 1, null, null);
const addOn = (...products: Product[]) => getOfferAddOn(new Offer(1, 'offer', false, 5, 0, 0, false, 0, products, false));

const chair = product(ProductTypeEnum.FLOOR, 12);
const badge = product(ProductTypeEnum.BADGE, 0, 'ACH_1');
const ninja = product(ProductTypeEnum.EFFECT, 108);

describe('getOfferAddOn', () => {
    it('marks a badge or a chat style that comes with something else', () => {
        expect(addOn(chair, badge)).toBe('badge');
        expect(addOn(chair, product(ProductTypeEnum.CHAT_STYLE, 40, '40'))).toBe('badge');
        expect(addOn(badge)).toBeNull();
        expect(addOn(chair)).toBeNull();
    });

    it('marks the ninja effect beside one product, and no other effect', () => {
        expect(addOn(chair, ninja)).toBe('ninja');
        expect(addOn(chair, product(ProductTypeEnum.EFFECT, 4))).toBeNull();
        expect(addOn(ninja)).toBeNull();
        expect(addOn(chair, chair, ninja)).toBeNull();
    });
});
