module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/css": "css" });
  eleventyConfig.addPassthroughCopy({ "src/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/logo.svg": "logo.svg" });
  eleventyConfig.addPassthroughCopy("public");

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
