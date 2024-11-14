export const imageSizes = (ratio: string) => {
  // return needed sizes
  switch (ratio) {
    case "64/27":
    case "21/9":
    case "2.3703703703703702":
      return { width: 2560, height: 1080 };
    case "16/9":
    case "1.7777777777777777":
      return { width: 1920, height: 1080 };
    case "16/10":
    case "1.6":
      return { width: 1920, height: 1200 };
    case "3/2":
    case "1.5":
      return { width: 3000, height: 2000 };
    default:
      return { width: 0, height: 0 };
  }
};
