import { GoogleGenAI, Type } from "@google/genai";

export interface SmartProductData {
  name: { tr: string; de: string; en: string };
  description: { tr: string; de: string; en: string };
  category: 'bakery' | 'meat' | 'dairy' | 'fruitVeg' | 'other';
  imageUrl: string;
  price?: number;
}

export const fetchProductByBarcode = async (barcode: string): Promise<SmartProductData | null> => {
  try {
    // 1. Try Open Food Facts API
    const offResponse = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
    const offData = await offResponse.json();

    let rawData = "";
    if (offData.status === 1) {
      const p = offData.product;
      rawData = `Product Name: ${p.product_name || ''}
      Brand: ${p.brands || ''}
      Categories: ${p.categories || ''}
      Description: ${p.ingredients_text || ''}
      Image: ${p.image_url || ''}`;
    }

    // 2. Use Gemini to translate and enrich data
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
    const prompt = rawData 
      ? `Based on this raw product data from a barcode scan, generate a structured product object in Turkish, German, and English.
      Raw Data: ${rawData}
      Barcode: ${barcode}
      
      If the raw data is sparse, use your knowledge about this barcode (${barcode}) to fill in the gaps.
      The product name should be descriptive (e.g., "Coca Cola 330ml Can" instead of just "Cola").
      Categories must be one of: bakery, meat, dairy, fruitVeg, other.`
      : `I scanned a barcode: ${barcode}. I don't have any other info. 
      Please identify exactly what this product is based on the barcode number. 
      Search your knowledge for this specific barcode: ${barcode}.
      Generate a structured product object in Turkish, German, and English.
      Include a descriptive name and a short description.
      Categories must be one of: bakery, meat, dairy, fruitVeg, other.
      If you are absolutely unsure, make a best guess based on common barcode patterns or return a generic "New Product" with the barcode as name.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            name: {
              type: Type.OBJECT,
              properties: {
                tr: { type: Type.STRING },
                de: { type: Type.STRING },
                en: { type: Type.STRING }
              },
              required: ['tr', 'de', 'en']
            },
            description: {
              type: Type.OBJECT,
              properties: {
                tr: { type: Type.STRING },
                de: { type: Type.STRING },
                en: { type: Type.STRING }
              },
              required: ['tr', 'de', 'en']
            },
            category: {
              type: Type.STRING,
              enum: ['bakery', 'meat', 'dairy', 'fruitVeg', 'other']
            },
            imageUrl: { type: Type.STRING }
          },
          required: ['name', 'description', 'category', 'imageUrl']
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    
    // Fallback image if Gemini doesn't provide one or it's broken
    if (!result.imageUrl && offData.status === 1) {
      result.imageUrl = offData.product.image_url;
    }

    return result as SmartProductData;
  } catch (error) {
    console.error('Smart fetch error:', error);
    return null;
  }
};
