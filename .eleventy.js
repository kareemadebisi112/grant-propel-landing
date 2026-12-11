module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/css": "css" });
  eleventyConfig.addPassthroughCopy({ "src/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/logo.svg": "logo.svg" });
  // Redesigned homepage assets
  eleventyConfig.addPassthroughCopy({ "src/home/fonts": "fonts" });
  eleventyConfig.addPassthroughCopy({ "src/home/img": "img" });
  eleventyConfig.addPassthroughCopy({ "src/home/favicon.svg": "favicon.svg" });
  eleventyConfig.addPassthroughCopy({ "src/home/og-image.png": "og-image.png" });
  eleventyConfig.addPassthroughCopy("public");

  eleventyConfig.addFilter("year", () => new Date().getFullYear());

  return {
    // src/survey/index.html is a self-contained page (own CSS and script). Emit .html files verbatim, no Liquid pass.
    htmlTemplateEngine: false,
    dir: {
      input: "src",
      includes: "_includes",
      output: "_site",
    },
  };
};
