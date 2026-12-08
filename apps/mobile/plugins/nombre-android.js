// El nombre que Android enseña bajo el icono: «Magna». En iOS lo pone CFBundleDisplayName (app.json); el `name`
// de Expo se queda como está porque de él salen los nombres internos del proyecto nativo.
const { withStringsXml } = require('expo/config-plugins');

module.exports = function nombreAndroid(config, nombre = 'Magna') {
  return withStringsXml(config, (c) => {
    const cadenas = c.modResults.resources.string ?? [];
    const actual = cadenas.find((s) => s.$.name === 'app_name');
    if (actual) actual._ = nombre;
    else cadenas.push({ $: { name: 'app_name' }, _: nombre });
    c.modResults.resources.string = cadenas;
    return c;
  });
};
