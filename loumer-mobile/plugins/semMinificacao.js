/*
 * Desliga o R8 (encolher/ofuscar o código) na APK de lançamento.
 * Com ele ligado, o Android trocava o nome de uma vista nativa do Expo e a app fechava
 * a meio ("Didn't find a correct constructor"). A APK fica um pouco maior, mas funciona.
 */
const { withGradleProperties } = require("expo/config-plugins");

module.exports = function semMinificacao(config) {
  return withGradleProperties(config, (cfg) => {
    const set = (key, value) => {
      cfg.modResults = cfg.modResults.filter((p) => !(p.type === "property" && p.key === key));
      cfg.modResults.push({ type: "property", key, value });
    };
    set("android.enableMinifyInReleaseBuilds", "false");
    set("android.enableShrinkResourcesInReleaseBuilds", "false");
    return cfg;
  });
};
