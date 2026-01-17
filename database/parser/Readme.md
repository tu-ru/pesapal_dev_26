## Parser Note

When using `nearley` with `moo` to compile the grammar from `grammar.ne` to `grammar.js`, the generated output defaults to CommonJS format (`require()` syntax). This causes some issues when testing at times. For on the go frontend compatibility with vite i used this plugin `vite-plugin-commonjs` 

### The Issue:

Every time you rebuild the grammar with: `bun run build:grammar`

The generated `grammar.js` file uses CommonJS syntax:

```javascript
const moo = require('moo');
module.exports = grammar;
```

### Solution Required:

After each build, you need to manually convert the output to ES module syntax:

```javascript
import moo from 'moo';
export default grammar;
```

### SOLUTION:
Build and convert grammar to es6 based module using: `bun run grammar`