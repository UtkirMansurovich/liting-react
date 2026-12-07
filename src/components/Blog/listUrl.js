import {BASE_URL} from "../../utills/constant";

/** Yangiliklar ro'yxatining sahifa hajmi. index.html'dagi oldindan so'rov bilan bir xil bo'lishi shart. */
export const PAGE_SIZE = 9;

/**
 * Kategoriya yozuvlari sahifasi (0 dan). Ro'yxat sahifasi va maqola ostidagi «Boshqa yangiliklar» bir xil
 * URL'ni ishlatadi — useFetch keshi tufayli bir marta yuklanadi.
 */
export const listUrl = (catId, page) =>
    `${BASE_URL}/api/blog/all/${encodeURIComponent(catId)}?page=${page}&pageSize=${PAGE_SIZE}`;
