import commonjs from '@rollup/plugin-commonjs';
import { nodeResolve } from '@rollup/plugin-node-resolve';

export default {
  input: 'database/parser/grammar.js',
  output: {
    file: 'database/parser/grammar-esm.js',
    format: 'es'
  },
  plugins: [nodeResolve(), commonjs()]
};
