function getDefaultExportFromCjs(x) {
  return x && x.__esModule && Object.prototype.hasOwnProperty.call(x, 'default') ? x['default'] : x;
}

function getAugmentedNamespace(n) {
  if (Object.prototype.hasOwnProperty.call(n, '__esModule')) return n;
  var f = n.default;
  if (typeof f == 'function') {
    var a = function a() {
      var isInstance = false;
      try {
        isInstance = this instanceof a;
      } catch {}
      if (isInstance) {
        return Reflect.construct(f, arguments, this.constructor);
      }
      return f.apply(this, arguments);
    };
    a.prototype = f.prototype;
  } else a = {};
  Object.defineProperty(a, '__esModule', { value: true });
  Object.keys(n).forEach(function (k) {
    var d = Object.getOwnPropertyDescriptor(n, k);
    Object.defineProperty(
      a,
      k,
      d.get ? d : (
        {
          enumerable: true,
          get: function () {
            return n[k];
          }
        }
      )
    );
  });
  return a;
}

var grammar$1 = { exports: {} };

var moo$2 = { exports: {} };

var moo$1 = moo$2.exports;

var hasRequiredMoo;

function requireMoo() {
  if (hasRequiredMoo) return moo$2.exports;
  hasRequiredMoo = 1;
  (function (module) {
    (function (root, factory) {
      if (module.exports) {
        module.exports = factory();
      } else {
        root.moo = factory();
      }
    })(moo$1, function () {
      var hasOwnProperty = Object.prototype.hasOwnProperty;
      var toString = Object.prototype.toString;
      var hasSticky = typeof new RegExp().sticky === 'boolean';

      /***************************************************************************/

      function isRegExp(o) {
        return o && toString.call(o) === '[object RegExp]';
      }
      function isObject(o) {
        return o && typeof o === 'object' && !isRegExp(o) && !Array.isArray(o);
      }

      function reEscape(s) {
        return s.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
      }
      function reGroups(s) {
        var re = new RegExp('|' + s);
        return re.exec('').length - 1;
      }
      function reCapture(s) {
        return '(' + s + ')';
      }
      function reUnion(regexps) {
        if (!regexps.length) return '(?!)';
        var source = regexps
          .map(function (s) {
            return '(?:' + s + ')';
          })
          .join('|');
        return '(?:' + source + ')';
      }

      function regexpOrLiteral(obj) {
        if (typeof obj === 'string') {
          return '(?:' + reEscape(obj) + ')';
        } else if (isRegExp(obj)) {
          // TODO: consider /u support
          if (obj.ignoreCase) throw new Error('RegExp /i flag not allowed');
          if (obj.global) throw new Error('RegExp /g flag is implied');
          if (obj.sticky) throw new Error('RegExp /y flag is implied');
          if (obj.multiline) throw new Error('RegExp /m flag is implied');
          return obj.source;
        } else {
          throw new Error('Not a pattern: ' + obj);
        }
      }

      function pad(s, length) {
        if (s.length > length) {
          return s;
        }
        return Array(length - s.length + 1).join(' ') + s;
      }

      function lastNLines(string, numLines) {
        var position = string.length;
        var lineBreaks = 0;
        while (true) {
          var idx = string.lastIndexOf('\n', position - 1);
          if (idx === -1) {
            break;
          } else {
            lineBreaks++;
          }
          position = idx;
          if (lineBreaks === numLines) {
            break;
          }
          if (position === 0) {
            break;
          }
        }
        var startPosition = lineBreaks < numLines ? 0 : position + 1;
        return string.substring(startPosition).split('\n');
      }

      function objectToRules(object) {
        var keys = Object.getOwnPropertyNames(object);
        var result = [];
        for (var i = 0; i < keys.length; i++) {
          var key = keys[i];
          var thing = object[key];
          var rules = [].concat(thing);
          if (key === 'include') {
            for (var j = 0; j < rules.length; j++) {
              result.push({ include: rules[j] });
            }
            continue;
          }
          var match = [];
          rules.forEach(function (rule) {
            if (isObject(rule)) {
              if (match.length) result.push(ruleOptions(key, match));
              result.push(ruleOptions(key, rule));
              match = [];
            } else {
              match.push(rule);
            }
          });
          if (match.length) result.push(ruleOptions(key, match));
        }
        return result;
      }

      function arrayToRules(array) {
        var result = [];
        for (var i = 0; i < array.length; i++) {
          var obj = array[i];
          if (obj.include) {
            var include = [].concat(obj.include);
            for (var j = 0; j < include.length; j++) {
              result.push({ include: include[j] });
            }
            continue;
          }
          if (!obj.type) {
            throw new Error('Rule has no type: ' + JSON.stringify(obj));
          }
          result.push(ruleOptions(obj.type, obj));
        }
        return result;
      }

      function ruleOptions(type, obj) {
        if (!isObject(obj)) {
          obj = { match: obj };
        }
        if (obj.include) {
          throw new Error('Matching rules cannot also include states');
        }

        // nb. error and fallback imply lineBreaks
        var options = {
          defaultType: type,
          lineBreaks: !!obj.error || !!obj.fallback,
          pop: false,
          next: null,
          push: null,
          error: false,
          fallback: false,
          value: null,
          type: null,
          shouldThrow: false
        };

        // Avoid Object.assign(), so we support IE9+
        for (var key in obj) {
          if (hasOwnProperty.call(obj, key)) {
            options[key] = obj[key];
          }
        }

        // type transform cannot be a string
        if (typeof options.type === 'string' && type !== options.type) {
          throw new Error(
            "Type transform cannot be a string (type '" +
              options.type +
              "' for token '" +
              type +
              "')"
          );
        }

        // convert to array
        var match = options.match;
        options.match =
          Array.isArray(match) ? match
          : match ? [match]
          : [];
        options.match.sort(function (a, b) {
          return (
            isRegExp(a) && isRegExp(b) ? 0
            : isRegExp(b) ? -1
            : isRegExp(a) ? 1
            : b.length - a.length
          );
        });
        return options;
      }

      function toRules(spec) {
        return Array.isArray(spec) ? arrayToRules(spec) : objectToRules(spec);
      }

      var defaultErrorRule = ruleOptions('error', { lineBreaks: true, shouldThrow: true });
      function compileRules(rules, hasStates) {
        var errorRule = null;
        var fast = Object.create(null);
        var fastAllowed = true;
        var unicodeFlag = null;
        var groups = [];
        var parts = [];

        // If there is a fallback rule, then disable fast matching
        for (var i = 0; i < rules.length; i++) {
          if (rules[i].fallback) {
            fastAllowed = false;
          }
        }

        for (var i = 0; i < rules.length; i++) {
          var options = rules[i];

          if (options.include) {
            // all valid inclusions are removed by states() preprocessor
            throw new Error('Inheritance is not allowed in stateless lexers');
          }

          if (options.error || options.fallback) {
            // errorRule can only be set once
            if (errorRule) {
              if (!options.fallback === !errorRule.fallback) {
                throw new Error(
                  'Multiple ' +
                    (options.fallback ? 'fallback' : 'error') +
                    " rules not allowed (for token '" +
                    options.defaultType +
                    "')"
                );
              } else {
                throw new Error(
                  "fallback and error are mutually exclusive (for token '" +
                    options.defaultType +
                    "')"
                );
              }
            }
            errorRule = options;
          }

          var match = options.match.slice();
          if (fastAllowed) {
            while (match.length && typeof match[0] === 'string' && match[0].length === 1) {
              var word = match.shift();
              fast[word.charCodeAt(0)] = options;
            }
          }

          // Warn about inappropriate state-switching options
          if (options.pop || options.push || options.next) {
            if (!hasStates) {
              throw new Error(
                "State-switching options are not allowed in stateless lexers (for token '" +
                  options.defaultType +
                  "')"
              );
            }
            if (options.fallback) {
              throw new Error(
                "State-switching options are not allowed on fallback tokens (for token '" +
                  options.defaultType +
                  "')"
              );
            }
          }

          // Only rules with a .match are included in the RegExp
          if (match.length === 0) {
            continue;
          }
          fastAllowed = false;

          groups.push(options);

          // Check unicode flag is used everywhere or nowhere
          for (var j = 0; j < match.length; j++) {
            var obj = match[j];
            if (!isRegExp(obj)) {
              continue;
            }

            if (unicodeFlag === null) {
              unicodeFlag = obj.unicode;
            } else if (unicodeFlag !== obj.unicode && options.fallback === false) {
              throw new Error('If one rule is /u then all must be');
            }
          }

          // convert to RegExp
          var pat = reUnion(match.map(regexpOrLiteral));

          // validate
          var regexp = new RegExp(pat);
          if (regexp.test('')) {
            throw new Error('RegExp matches empty string: ' + regexp);
          }
          var groupCount = reGroups(pat);
          if (groupCount > 0) {
            throw new Error('RegExp has capture groups: ' + regexp + '\nUse (?: … ) instead');
          }

          // try and detect rules matching newlines
          if (!options.lineBreaks && regexp.test('\n')) {
            throw new Error('Rule should declare lineBreaks: ' + regexp);
          }

          // store regex
          parts.push(reCapture(pat));
        }

        // If there's no fallback rule, use the sticky flag so we only look for
        // matches at the current index.
        //
        // If we don't support the sticky flag, then fake it using an irrefutable
        // match (i.e. an empty pattern).
        var fallbackRule = errorRule && errorRule.fallback;
        var flags = hasSticky && !fallbackRule ? 'ym' : 'gm';
        var suffix = hasSticky || fallbackRule ? '' : '|';

        if (unicodeFlag === true) flags += 'u';
        var combined = new RegExp(reUnion(parts) + suffix, flags);
        return {
          regexp: combined,
          groups: groups,
          fast: fast,
          error: errorRule || defaultErrorRule
        };
      }

      function compile(rules) {
        var result = compileRules(toRules(rules));
        return new Lexer({ start: result }, 'start');
      }

      function checkStateGroup(g, name, map) {
        var state = g && (g.push || g.next);
        if (state && !map[state]) {
          throw new Error(
            "Missing state '" +
              state +
              "' (in token '" +
              g.defaultType +
              "' of state '" +
              name +
              "')"
          );
        }
        if (g && g.pop && +g.pop !== 1) {
          throw new Error(
            "pop must be 1 (in token '" + g.defaultType + "' of state '" + name + "')"
          );
        }
      }
      function compileStates(states, start) {
        var all = states.$all ? toRules(states.$all) : [];
        delete states.$all;

        var keys = Object.getOwnPropertyNames(states);
        if (!start) start = keys[0];

        var ruleMap = Object.create(null);
        for (var i = 0; i < keys.length; i++) {
          var key = keys[i];
          ruleMap[key] = toRules(states[key]).concat(all);
        }
        for (var i = 0; i < keys.length; i++) {
          var key = keys[i];
          var rules = ruleMap[key];
          var included = Object.create(null);
          for (var j = 0; j < rules.length; j++) {
            var rule = rules[j];
            if (!rule.include) continue;
            var splice = [j, 1];
            if (rule.include !== key && !included[rule.include]) {
              included[rule.include] = true;
              var newRules = ruleMap[rule.include];
              if (!newRules) {
                throw new Error(
                  "Cannot include nonexistent state '" + rule.include + "' (in state '" + key + "')"
                );
              }
              for (var k = 0; k < newRules.length; k++) {
                var newRule = newRules[k];
                if (rules.indexOf(newRule) !== -1) continue;
                splice.push(newRule);
              }
            }
            rules.splice.apply(rules, splice);
            j--;
          }
        }

        var map = Object.create(null);
        for (var i = 0; i < keys.length; i++) {
          var key = keys[i];
          map[key] = compileRules(ruleMap[key], true);
        }

        for (var i = 0; i < keys.length; i++) {
          var name = keys[i];
          var state = map[name];
          var groups = state.groups;
          for (var j = 0; j < groups.length; j++) {
            checkStateGroup(groups[j], name, map);
          }
          var fastKeys = Object.getOwnPropertyNames(state.fast);
          for (var j = 0; j < fastKeys.length; j++) {
            checkStateGroup(state.fast[fastKeys[j]], name, map);
          }
        }

        return new Lexer(map, start);
      }

      function keywordTransform(map) {
        // Use a JavaScript Map to map keywords to their corresponding token type
        // unless Map is unsupported, then fall back to using an Object:
        var isMap = typeof Map !== 'undefined';
        var reverseMap = isMap ? new Map() : Object.create(null);

        var types = Object.getOwnPropertyNames(map);
        for (var i = 0; i < types.length; i++) {
          var tokenType = types[i];
          var item = map[tokenType];
          var keywordList = Array.isArray(item) ? item : [item];
          keywordList.forEach(function (keyword) {
            if (typeof keyword !== 'string') {
              throw new Error("keyword must be string (in keyword '" + tokenType + "')");
            }
            if (isMap) {
              reverseMap.set(keyword, tokenType);
            } else {
              reverseMap[keyword] = tokenType;
            }
          });
        }
        return function (k) {
          return isMap ? reverseMap.get(k) : reverseMap[k];
        };
      }

      /***************************************************************************/

      var Lexer = function (states, state) {
        this.startState = state;
        this.states = states;
        this.buffer = '';
        this.stack = [];
        this.reset();
      };

      Lexer.prototype.reset = function (data, info) {
        this.buffer = data || '';
        this.index = 0;
        this.line = info ? info.line : 1;
        this.col = info ? info.col : 1;
        this.queuedToken = info ? info.queuedToken : null;
        this.queuedText = info ? info.queuedText : '';
        this.queuedThrow = info ? info.queuedThrow : null;
        this.setState(info ? info.state : this.startState);
        this.stack = info && info.stack ? info.stack.slice() : [];
        return this;
      };

      Lexer.prototype.save = function () {
        return {
          line: this.line,
          col: this.col,
          state: this.state,
          stack: this.stack.slice(),
          queuedToken: this.queuedToken,
          queuedText: this.queuedText,
          queuedThrow: this.queuedThrow
        };
      };

      Lexer.prototype.setState = function (state) {
        if (!state || this.state === state) return;
        this.state = state;
        var info = this.states[state];
        this.groups = info.groups;
        this.error = info.error;
        this.re = info.regexp;
        this.fast = info.fast;
      };

      Lexer.prototype.popState = function () {
        this.setState(this.stack.pop());
      };

      Lexer.prototype.pushState = function (state) {
        this.stack.push(this.state);
        this.setState(state);
      };

      var eat =
        hasSticky ?
          function (re, buffer) {
            // assume re is /y
            return re.exec(buffer);
          }
        : function (re, buffer) {
            // assume re is /g
            var match = re.exec(buffer);
            // will always match, since we used the |(?:) trick
            if (match[0].length === 0) {
              return null;
            }
            return match;
          };

      Lexer.prototype._getGroup = function (match) {
        var groupCount = this.groups.length;
        for (var i = 0; i < groupCount; i++) {
          if (match[i + 1] !== undefined) {
            return this.groups[i];
          }
        }
        throw new Error('Cannot find token type for matched text');
      };

      function tokenToString() {
        return this.value;
      }

      Lexer.prototype.next = function () {
        var index = this.index;

        // If a fallback token matched, we don't need to re-run the RegExp
        if (this.queuedGroup) {
          var token = this._token(this.queuedGroup, this.queuedText, index);
          this.queuedGroup = null;
          this.queuedText = '';
          return token;
        }

        var buffer = this.buffer;
        if (index === buffer.length) {
          return; // EOF
        }

        // Fast matching for single characters
        var group = this.fast[buffer.charCodeAt(index)];
        if (group) {
          return this._token(group, buffer.charAt(index), index);
        }

        // Execute RegExp
        var re = this.re;
        re.lastIndex = index;
        var match = eat(re, buffer);

        // Error tokens match the remaining buffer
        var error = this.error;
        if (match == null) {
          return this._token(error, buffer.slice(index, buffer.length), index);
        }

        var group = this._getGroup(match);
        var text = match[0];

        if (error.fallback && match.index !== index) {
          this.queuedGroup = group;
          this.queuedText = text;

          // Fallback tokens contain the unmatched portion of the buffer
          return this._token(error, buffer.slice(index, match.index), index);
        }

        return this._token(group, text, index);
      };

      Lexer.prototype._token = function (group, text, offset) {
        // count line breaks
        var lineBreaks = 0;
        if (group.lineBreaks) {
          var matchNL = /\n/g;
          var nl = 1;
          if (text === '\n') {
            lineBreaks = 1;
          } else {
            while (matchNL.exec(text)) {
              lineBreaks++;
              nl = matchNL.lastIndex;
            }
          }
        }

        var token = {
          type: (typeof group.type === 'function' && group.type(text)) || group.defaultType,
          value: typeof group.value === 'function' ? group.value(text) : text,
          text: text,
          toString: tokenToString,
          offset: offset,
          lineBreaks: lineBreaks,
          line: this.line,
          col: this.col
        };
        // nb. adding more props to token object will make V8 sad!

        var size = text.length;
        this.index += size;
        this.line += lineBreaks;
        if (lineBreaks !== 0) {
          this.col = size - nl + 1;
        } else {
          this.col += size;
        }

        // throw, if no rule with {error: true}
        if (group.shouldThrow) {
          var err = new Error(this.formatError(token, 'invalid syntax'));
          throw err;
        }

        if (group.pop) this.popState();
        else if (group.push) this.pushState(group.push);
        else if (group.next) this.setState(group.next);

        return token;
      };

      if (typeof Symbol !== 'undefined' && Symbol.iterator) {
        var LexerIterator = function (lexer) {
          this.lexer = lexer;
        };

        LexerIterator.prototype.next = function () {
          var token = this.lexer.next();
          return { value: token, done: !token };
        };

        LexerIterator.prototype[Symbol.iterator] = function () {
          return this;
        };

        Lexer.prototype[Symbol.iterator] = function () {
          return new LexerIterator(this);
        };
      }

      Lexer.prototype.formatError = function (token, message) {
        if (token == null) {
          // An undefined token indicates EOF
          var text = this.buffer.slice(this.index);
          var token = {
            text: text,
            offset: this.index,
            lineBreaks: text.indexOf('\n') === -1 ? 0 : 1,
            line: this.line,
            col: this.col
          };
        }

        var numLinesAround = 2;
        var firstDisplayedLine = Math.max(token.line - numLinesAround, 1);
        var lastDisplayedLine = token.line + numLinesAround;
        var lastLineDigits = String(lastDisplayedLine).length;
        var displayedLines = lastNLines(
          this.buffer,
          this.line - token.line + numLinesAround + 1
        ).slice(0, 5);
        var errorLines = [];
        errorLines.push(message + ' at line ' + token.line + ' col ' + token.col + ':');
        errorLines.push('');
        for (var i = 0; i < displayedLines.length; i++) {
          var line = displayedLines[i];
          var lineNo = firstDisplayedLine + i;
          errorLines.push(pad(String(lineNo), lastLineDigits) + '  ' + line);
          if (lineNo === token.line) {
            errorLines.push(pad('', lastLineDigits + token.col + 1) + '^');
          }
        }
        return errorLines.join('\n');
      };

      Lexer.prototype.clone = function () {
        return new Lexer(this.states, this.state);
      };

      Lexer.prototype.has = function (tokenType) {
        return true;
      };

      return {
        compile: compile,
        states: compileStates,
        error: Object.freeze({ error: true }),
        fallback: Object.freeze({ fallback: true }),
        keywords: keywordTransform
      };
    });
  })(moo$2);
  return moo$2.exports;
}

var mooExports = requireMoo();
var moo = /*@__PURE__*/ getDefaultExportFromCjs(mooExports);

const lexer = moo.compile({
  ws: { match: /\s+/, lineBreaks: true },
  comment: { match: /--.*$/, lineBreaks: true },

  // Keywords - must come before identifier
  CREATE: /CREATE\b/,
  TABLE: /TABLE\b/,
  DROP: /DROP\b/,
  INSERT: /INSERT\b/,
  INTO: /INTO\b/,
  VALUES: /VALUES\b/,
  SELECT: /SELECT\b/,
  FROM: /FROM\b/,
  WHERE: /WHERE\b/,
  UPDATE: /UPDATE\b/,
  SET: /SET\b/,
  DELETE: /DELETE\b/,
  ORDER: /ORDER\b/,
  BY: /BY\b/,
  ASC: /ASC\b/,
  DESC: /DESC\b/,
  LIMIT: /LIMIT\b/,
  ALTER: /ALTER\b/,
  RENAME: /RENAME\b/,
  TO: /TO\b/,

  // JOIN keywords
  JOIN: /JOIN\b/,
  ON: /ON\b/,
  INNER: /INNER\b/,
  LEFT: /LEFT\b/,
  RIGHT: /RIGHT\b/,

  // Data types
  INTEGER: /INTEGER\b/,
  TEXT: /TEXT\b/,
  BOOLEAN: /BOOLEAN\b/,

  // Constraints
  PRIMARY: /PRIMARY\b/,
  KEY: /KEY\b/,
  NOT: /NOT\b/,
  NULL: /NULL\b/,
  UNIQUE: /UNIQUE\b/,
  AUTO_INCREMENT: /AUTO_INCREMENT\b/,
  AUTOINCREMENT: /AUTOINCREMENT\b/,

  // Schema features
  DEFAULT: /DEFAULT\b/,
  REFERENCES: /REFERENCES\b/,

  // Introspection commands
  DESCRIBE: /DESCRIBE\b/,
  SHOW: /SHOW\b/,
  TABLES: /TABLES\b/,

  // Boolean literals
  boolean: /true|false/,

  // Identifier must come AFTER all keywords
  identifier: /[a-zA-Z_][a-zA-Z0-9_]*/,

  string: /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/,
  number: /[+-]?(?:\d+\.?\d*|\.\d+)/,
  operator: ['=', '!=', '<', '>', '<=', '>='],
  star: '*',
  dot: '.',
  lparen: '(',
  rparen: ')',
  comma: ',',
  semicolon: ';',
  invalid: moo.error
});

var lexer$1 = /*#__PURE__*/ Object.freeze({
  __proto__: null,
  lexer: lexer
});

var require$$0 = /*@__PURE__*/ getAugmentedNamespace(lexer$1);

const ColumnType = {
  INTEGER: 'INTEGER',
  TEXT: 'TEXT',
  BOOLEAN: 'BOOLEAN'
};

// Constraint constants
const ConstraintType = {
  PRIMARY_KEY: 'PRIMARY KEY',
  NOT_NULL: 'NOT NULL',
  UNIQUE: 'UNIQUE',
  AUTO_INCREMENT: 'AUTO_INCREMENT'
};

// Where operator constants
const OperatorType = {
  EQUAL: '=',
  NOT_EQUAL: '!=',
  LESS_THAN: '<',
  GREATER_THAN: '>',
  LESS_THAN_OR_EQUAL: '<=',
  GREATER_THAN_OR_EQUAL: '>='
};

// Statement type constants
const StatementType = {
  CREATE_TABLE: 'CREATE_TABLE',
  DROP_TABLE: 'DROP_TABLE',
  ALTER_TABLE: 'ALTER_TABLE',
  INSERT: 'INSERT',
  SELECT: 'SELECT',
  UPDATE: 'UPDATE',
  DELETE: 'DELETE',
  DESCRIBE: 'DESCRIBE',
  SHOW_TABLES: 'SHOW_TABLES'
};

// Order direction constants
const OrderDirection = {
  ASC: 'ASC',
  DESC: 'DESC'
};

// Join type constants
const JoinType = {
  INNER: 'INNER',
  LEFT: 'LEFT',
  RIGHT: 'RIGHT'
};

var ast = /*#__PURE__*/ Object.freeze({
  __proto__: null,
  ColumnType: ColumnType,
  ConstraintType: ConstraintType,
  JoinType: JoinType,
  OperatorType: OperatorType,
  OrderDirection: OrderDirection,
  StatementType: StatementType
});

var require$$1 = /*@__PURE__*/ getAugmentedNamespace(ast);

var hasRequiredGrammar;

function requireGrammar() {
  if (hasRequiredGrammar) return grammar$1.exports;
  hasRequiredGrammar = 1;
  (function (module) {
    // Generated automatically by nearley, version 2.20.1
    // http://github.com/Hardmath123/nearley
    (function () {
      function id(x) {
        return x[0];
      }

      const lexer = require$$0.lexer;
      const { StatementType } = require$$1;
      var grammar = {
        Lexer: lexer,
        ParserRules: [
          { name: 'main', symbols: ['_', 'statement', '_'], postprocess: (d) => d[1] },
          { name: 'statement', symbols: ['create_table_stmt'], postprocess: (d) => d[0] },
          { name: 'statement', symbols: ['drop_table_stmt'], postprocess: (d) => d[0] },
          { name: 'statement', symbols: ['alter_table_stmt'], postprocess: (d) => d[0] },
          { name: 'statement', symbols: ['insert_stmt'], postprocess: (d) => d[0] },
          { name: 'statement', symbols: ['select_stmt'], postprocess: (d) => d[0] },
          { name: 'statement', symbols: ['update_stmt'], postprocess: (d) => d[0] },
          { name: 'statement', symbols: ['delete_stmt'], postprocess: (d) => d[0] },
          { name: 'statement', symbols: ['describe_stmt'], postprocess: (d) => d[0] },
          { name: 'statement', symbols: ['show_tables_stmt'], postprocess: (d) => d[0] },
          { name: 'create_table_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
          {
            name: 'create_table_stmt$ebnf$1',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          {
            name: 'create_table_stmt',
            symbols: [
              'CREATE',
              '_',
              'TABLE',
              '_',
              'identifier',
              '_',
              'lparen',
              '_',
              'column_def_list',
              '_',
              'rparen',
              '_',
              'create_table_stmt$ebnf$1'
            ],
            postprocess: (d) => ({
              type: StatementType.CREATE_TABLE,
              tableName: d[4].value,
              columns: d[8]
            })
          },
          { name: 'column_def_list', symbols: ['column_def'], postprocess: (d) => [d[0]] },
          {
            name: 'column_def_list',
            symbols: ['column_def', '_', 'comma', '_', 'column_def_list'],
            postprocess: (d) => [d[0], ...d[4]]
          },
          {
            name: 'column_def',
            symbols: ['identifier', '_', 'data_type'],
            postprocess: (d) => ({
              name: d[0].value,
              type: d[2],
              constraints: [],
              default: null,
              references: null
            })
          },
          {
            name: 'column_def',
            symbols: ['identifier', '_', 'data_type', '_', 'column_modifiers'],
            postprocess: (d) => {
              const mods = d[4];
              return {
                name: d[0].value,
                type: d[2],
                constraints: mods.constraints,
                default: mods.hasOwnProperty('default') ? mods.default : null,
                references: mods.references
              };
            }
          },
          {
            name: 'column_modifiers',
            symbols: ['column_modifier'],
            postprocess: (d) => ({
              constraints: d[0].constraints ?? [],
              references: d[0].references ?? null,
              ...(d[0].hasOwnProperty('default') ? { default: d[0].default } : {})
            })
          },
          {
            name: 'column_modifiers',
            symbols: ['column_modifiers', '_', 'column_modifier'],
            postprocess: (d) => {
              const prev = d[0];
              const curr = d[2];

              return {
                constraints: [...(prev.constraints ?? []), ...(curr.constraints ?? [])],
                references: curr.references ?? prev.references,
                ...(curr.hasOwnProperty('default') ? { default: curr.default }
                : prev.hasOwnProperty('default') ? { default: prev.default }
                : {})
              };
            }
          },
          {
            name: 'column_modifier',
            symbols: ['column_constraint'],
            postprocess: (d) => ({ constraints: [d[0]] })
          },
          {
            name: 'column_modifier',
            symbols: ['default_clause'],
            postprocess: (d) => ({ default: d[0] })
          },
          {
            name: 'column_modifier',
            symbols: ['references_clause'],
            postprocess: (d) => ({ references: d[0] })
          },
          {
            name: 'column_constraint',
            symbols: ['PRIMARY', '_', 'KEY'],
            postprocess: () => 'PRIMARY KEY'
          },
          {
            name: 'column_constraint',
            symbols: ['NOT', '_', 'NULL'],
            postprocess: () => 'NOT NULL'
          },
          { name: 'column_constraint', symbols: ['UNIQUE'], postprocess: () => 'UNIQUE' },
          {
            name: 'column_constraint',
            symbols: ['AUTO_INCREMENT'],
            postprocess: () => 'AUTO_INCREMENT'
          },
          {
            name: 'column_constraint',
            symbols: ['AUTOINCREMENT'],
            postprocess: () => 'AUTO_INCREMENT'
          },
          { name: 'default_clause', symbols: ['DEFAULT', '_', 'value'], postprocess: (d) => d[2] },
          {
            name: 'references_clause',
            symbols: [
              'REFERENCES',
              '_',
              'identifier',
              '_',
              'lparen',
              '_',
              'identifier',
              '_',
              'rparen'
            ],
            postprocess: (d) => ({
              table: d[2].value,
              column: d[6].value
            })
          },
          { name: 'data_type', symbols: ['INTEGER'], postprocess: () => 'INTEGER' },
          { name: 'data_type', symbols: ['TEXT'], postprocess: () => 'TEXT' },
          { name: 'data_type', symbols: ['BOOLEAN'], postprocess: () => 'BOOLEAN' },
          { name: 'drop_table_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
          {
            name: 'drop_table_stmt$ebnf$1',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          {
            name: 'drop_table_stmt',
            symbols: ['DROP', '_', 'TABLE', '_', 'identifier', '_', 'drop_table_stmt$ebnf$1'],
            postprocess: (d) => ({
              type: StatementType.DROP_TABLE,
              tableName: d[4].value
            })
          },
          { name: 'alter_table_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
          {
            name: 'alter_table_stmt$ebnf$1',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          {
            name: 'alter_table_stmt',
            symbols: [
              'ALTER',
              '_',
              'TABLE',
              '_',
              'identifier',
              '_',
              'rename_table_clause',
              '_',
              'alter_table_stmt$ebnf$1'
            ],
            postprocess: (d) => ({
              type: StatementType.ALTER_TABLE,
              tableName: d[4].value,
              operation: d[6]
            })
          },
          {
            name: 'rename_table_clause',
            symbols: ['RENAME', '_', 'TO', '_', 'identifier'],
            postprocess: (d) => ({
              type: 'RENAME',
              newName: d[4].value
            })
          },
          { name: 'insert_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
          {
            name: 'insert_stmt$ebnf$1',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          {
            name: 'insert_stmt',
            symbols: [
              'INSERT',
              '_',
              'INTO',
              '_',
              'identifier',
              '_',
              'VALUES',
              '_',
              'value_group_list',
              '_',
              'insert_stmt$ebnf$1'
            ],
            postprocess: (d) => ({
              type: StatementType.INSERT,
              tableName: d[4].value,
              values: d[8]
            })
          },
          { name: 'value_group_list', symbols: ['value_group'], postprocess: (d) => [d[0]] },
          {
            name: 'value_group_list',
            symbols: ['value_group', '_', 'comma', '_', 'value_group_list'],
            postprocess: (d) => [d[0], ...d[4]]
          },
          {
            name: 'value_group',
            symbols: ['lparen', '_', 'value_items', '_', 'rparen'],
            postprocess: (d) => d[2]
          },
          { name: 'value_items', symbols: ['value'], postprocess: (d) => [d[0]] },
          {
            name: 'value_items',
            symbols: ['value', '_', 'comma', '_', 'value_items'],
            postprocess: (d) => [d[0], ...d[4]]
          },
          { name: 'value', symbols: ['string'], postprocess: (d) => d[0].value.slice(1, -1) },
          { name: 'value', symbols: ['number'], postprocess: (d) => parseFloat(d[0].value) },
          {
            name: 'value',
            symbols: ['boolean'],
            postprocess: (d) => d[0].value.toLowerCase() === 'true'
          },
          { name: 'value', symbols: ['NULL'], postprocess: () => null },
          { name: 'select_stmt$ebnf$1', symbols: ['join_clause'], postprocess: id },
          {
            name: 'select_stmt$ebnf$1',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          { name: 'select_stmt$ebnf$2', symbols: ['where_clause'], postprocess: id },
          {
            name: 'select_stmt$ebnf$2',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          { name: 'select_stmt$ebnf$3', symbols: ['order_by_clause'], postprocess: id },
          {
            name: 'select_stmt$ebnf$3',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          { name: 'select_stmt$ebnf$4', symbols: ['limit_clause'], postprocess: id },
          {
            name: 'select_stmt$ebnf$4',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          { name: 'select_stmt$ebnf$5', symbols: ['semicolon'], postprocess: id },
          {
            name: 'select_stmt$ebnf$5',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          {
            name: 'select_stmt',
            symbols: [
              'SELECT',
              '_',
              'select_list',
              '_',
              'FROM',
              '_',
              'identifier',
              '_',
              'select_stmt$ebnf$1',
              '_',
              'select_stmt$ebnf$2',
              '_',
              'select_stmt$ebnf$3',
              '_',
              'select_stmt$ebnf$4',
              '_',
              'select_stmt$ebnf$5'
            ],
            postprocess: (d) => ({
              type: StatementType.SELECT,
              columns: d[2],
              tableName: d[6].value,
              joins: d[8] || [],
              where: d[10],
              orderBy: d[12],
              limit: d[14]
            })
          },
          { name: 'select_list', symbols: ['star'], postprocess: () => '*' },
          { name: 'select_list', symbols: ['column_list'], postprocess: (d) => d[0] },
          { name: 'column_list', symbols: ['column_ref'], postprocess: (d) => [d[0]] },
          {
            name: 'column_list',
            symbols: ['column_ref', '_', 'comma', '_', 'column_list'],
            postprocess: (d) => [d[0], ...d[4]]
          },
          {
            name: 'column_ref',
            symbols: ['identifier', '_', 'dot', '_', 'identifier'],
            postprocess: (d) => `${d[0].value}.${d[4].value}`
          },
          { name: 'column_ref', symbols: ['identifier'], postprocess: (d) => d[0].value },
          { name: 'join_clause', symbols: ['join'], postprocess: (d) => [d[0]] },
          {
            name: 'join_clause',
            symbols: ['join', '_', 'join_clause'],
            postprocess: (d) => [d[0], ...d[2]]
          },
          {
            name: 'join',
            symbols: [
              'join_type',
              '_',
              'JOIN',
              '_',
              'identifier',
              '_',
              'ON',
              '_',
              'join_condition'
            ],
            postprocess: (d) => ({
              type: d[0],
              table: d[4].value,
              on: d[8]
            })
          },
          { name: 'join_type', symbols: ['INNER'], postprocess: () => 'INNER' },
          { name: 'join_type', symbols: ['LEFT'], postprocess: () => 'LEFT' },
          { name: 'join_type', symbols: ['RIGHT'], postprocess: () => 'RIGHT' },
          { name: 'join_type', symbols: [], postprocess: () => 'INNER' },
          {
            name: 'join_condition',
            symbols: ['column_ref', '_', 'equals', '_', 'column_ref'],
            postprocess: (d) => ({
              left: d[0],
              operator: '=',
              right: d[4]
            })
          },
          { name: 'update_stmt$ebnf$1', symbols: ['where_clause'], postprocess: id },
          {
            name: 'update_stmt$ebnf$1',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          { name: 'update_stmt$ebnf$2', symbols: ['semicolon'], postprocess: id },
          {
            name: 'update_stmt$ebnf$2',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          {
            name: 'update_stmt',
            symbols: [
              'UPDATE',
              '_',
              'identifier',
              '_',
              'SET',
              '_',
              'assignment_list',
              '_',
              'update_stmt$ebnf$1',
              '_',
              'update_stmt$ebnf$2'
            ],
            postprocess: (d) => ({
              type: StatementType.UPDATE,
              tableName: d[2].value,
              assignments: d[6],
              where: d[8]
            })
          },
          { name: 'assignment_list', symbols: ['assignment'], postprocess: (d) => [d[0]] },
          {
            name: 'assignment_list',
            symbols: ['assignment', '_', 'comma', '_', 'assignment_list'],
            postprocess: (d) => [d[0], ...d[4]]
          },
          {
            name: 'assignment',
            symbols: ['identifier', '_', 'equals', '_', 'value'],
            postprocess: (d) => ({
              column: d[0].value,
              value: d[4]
            })
          },
          { name: 'delete_stmt$ebnf$1', symbols: ['where_clause'], postprocess: id },
          {
            name: 'delete_stmt$ebnf$1',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          { name: 'delete_stmt$ebnf$2', symbols: ['semicolon'], postprocess: id },
          {
            name: 'delete_stmt$ebnf$2',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          {
            name: 'delete_stmt',
            symbols: [
              'DELETE',
              '_',
              'FROM',
              '_',
              'identifier',
              '_',
              'delete_stmt$ebnf$1',
              '_',
              'delete_stmt$ebnf$2'
            ],
            postprocess: (d) => ({
              type: StatementType.DELETE,
              tableName: d[4].value,
              where: d[6]
            })
          },
          { name: 'describe_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
          {
            name: 'describe_stmt$ebnf$1',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          {
            name: 'describe_stmt',
            symbols: ['DESCRIBE', '_', 'identifier', '_', 'describe_stmt$ebnf$1'],
            postprocess: (d) => ({
              type: StatementType.DESCRIBE,
              tableName: d[2].value
            })
          },
          { name: 'show_tables_stmt$ebnf$1', symbols: ['semicolon'], postprocess: id },
          {
            name: 'show_tables_stmt$ebnf$1',
            symbols: [],
            postprocess: function (d) {
              return null;
            }
          },
          {
            name: 'show_tables_stmt',
            symbols: ['SHOW', '_', 'TABLES', '_', 'show_tables_stmt$ebnf$1'],
            postprocess: () => ({ type: StatementType.SHOW_TABLES })
          },
          { name: 'where_clause', symbols: ['WHERE', '_', 'condition'], postprocess: (d) => d[2] },
          {
            name: 'condition',
            symbols: ['column_ref', '_', 'operator', '_', 'value'],
            postprocess: (d) => ({
              column: d[0],
              operator: d[2].value,
              value: d[4]
            })
          },
          {
            name: 'order_by_clause',
            symbols: ['ORDER', '_', 'BY', '_', 'column_ref', '_', 'direction'],
            postprocess: (d) => ({
              column: d[4],
              direction: d[6]
            })
          },
          { name: 'direction', symbols: ['ASC'], postprocess: () => 'ASC' },
          { name: 'direction', symbols: ['DESC'], postprocess: () => 'DESC' },
          {
            name: 'limit_clause',
            symbols: ['LIMIT', '_', 'number'],
            postprocess: (d) => parseInt(d[2].value)
          },
          {
            name: 'identifier',
            symbols: [lexer.has('identifier') ? { type: 'identifier' } : identifier],
            postprocess: (d) => d[0]
          },
          {
            name: 'string',
            symbols: [lexer.has('string') ? { type: 'string' } : string],
            postprocess: (d) => d[0]
          },
          {
            name: 'number',
            symbols: [lexer.has('number') ? { type: 'number' } : number],
            postprocess: (d) => d[0]
          },
          {
            name: 'boolean',
            symbols: [lexer.has('boolean') ? { type: 'boolean' } : boolean],
            postprocess: (d) => d[0]
          },
          {
            name: 'star',
            symbols: [lexer.has('star') ? { type: 'star' } : star],
            postprocess: (d) => d[0]
          },
          {
            name: 'lparen',
            symbols: [lexer.has('lparen') ? { type: 'lparen' } : lparen],
            postprocess: () => null
          },
          {
            name: 'rparen',
            symbols: [lexer.has('rparen') ? { type: 'rparen' } : rparen],
            postprocess: () => null
          },
          {
            name: 'comma',
            symbols: [lexer.has('comma') ? { type: 'comma' } : comma],
            postprocess: () => null
          },
          {
            name: 'semicolon',
            symbols: [lexer.has('semicolon') ? { type: 'semicolon' } : semicolon],
            postprocess: () => null
          },
          {
            name: 'dot',
            symbols: [lexer.has('dot') ? { type: 'dot' } : dot],
            postprocess: () => null
          },
          {
            name: 'equals',
            symbols: [lexer.has('operator') ? { type: 'operator' } : operator],
            postprocess: (d) => d[0]
          },
          {
            name: 'operator',
            symbols: [lexer.has('operator') ? { type: 'operator' } : operator],
            postprocess: (d) => d[0]
          },
          { name: 'CREATE', symbols: [lexer.has('CREATE') ? { type: 'CREATE' } : CREATE] },
          { name: 'TABLE', symbols: [lexer.has('TABLE') ? { type: 'TABLE' } : TABLE] },
          { name: 'DROP', symbols: [lexer.has('DROP') ? { type: 'DROP' } : DROP] },
          { name: 'INSERT', symbols: [lexer.has('INSERT') ? { type: 'INSERT' } : INSERT] },
          { name: 'INTO', symbols: [lexer.has('INTO') ? { type: 'INTO' } : INTO] },
          { name: 'VALUES', symbols: [lexer.has('VALUES') ? { type: 'VALUES' } : VALUES] },
          { name: 'SELECT', symbols: [lexer.has('SELECT') ? { type: 'SELECT' } : SELECT] },
          { name: 'FROM', symbols: [lexer.has('FROM') ? { type: 'FROM' } : FROM] },
          { name: 'WHERE', symbols: [lexer.has('WHERE') ? { type: 'WHERE' } : WHERE] },
          { name: 'UPDATE', symbols: [lexer.has('UPDATE') ? { type: 'UPDATE' } : UPDATE] },
          { name: 'SET', symbols: [lexer.has('SET') ? { type: 'SET' } : SET] },
          { name: 'DELETE', symbols: [lexer.has('DELETE') ? { type: 'DELETE' } : DELETE] },
          { name: 'ORDER', symbols: [lexer.has('ORDER') ? { type: 'ORDER' } : ORDER] },
          { name: 'BY', symbols: [lexer.has('BY') ? { type: 'BY' } : BY] },
          { name: 'ASC', symbols: [lexer.has('ASC') ? { type: 'ASC' } : ASC] },
          { name: 'DESC', symbols: [lexer.has('DESC') ? { type: 'DESC' } : DESC] },
          { name: 'LIMIT', symbols: [lexer.has('LIMIT') ? { type: 'LIMIT' } : LIMIT] },
          { name: 'ALTER', symbols: [lexer.has('ALTER') ? { type: 'ALTER' } : ALTER] },
          { name: 'RENAME', symbols: [lexer.has('RENAME') ? { type: 'RENAME' } : RENAME] },
          { name: 'TO', symbols: [lexer.has('TO') ? { type: 'TO' } : TO] },
          { name: 'INTEGER', symbols: [lexer.has('INTEGER') ? { type: 'INTEGER' } : INTEGER] },
          { name: 'TEXT', symbols: [lexer.has('TEXT') ? { type: 'TEXT' } : TEXT] },
          { name: 'BOOLEAN', symbols: [lexer.has('BOOLEAN') ? { type: 'BOOLEAN' } : BOOLEAN] },
          { name: 'PRIMARY', symbols: [lexer.has('PRIMARY') ? { type: 'PRIMARY' } : PRIMARY] },
          { name: 'KEY', symbols: [lexer.has('KEY') ? { type: 'KEY' } : KEY] },
          { name: 'NOT', symbols: [lexer.has('NOT') ? { type: 'NOT' } : NOT] },
          { name: 'NULL', symbols: [lexer.has('NULL') ? { type: 'NULL' } : NULL] },
          { name: 'UNIQUE', symbols: [lexer.has('UNIQUE') ? { type: 'UNIQUE' } : UNIQUE] },
          {
            name: 'AUTO_INCREMENT',
            symbols: [lexer.has('AUTO_INCREMENT') ? { type: 'AUTO_INCREMENT' } : AUTO_INCREMENT]
          },
          {
            name: 'AUTOINCREMENT',
            symbols: [lexer.has('AUTOINCREMENT') ? { type: 'AUTOINCREMENT' } : AUTOINCREMENT]
          },
          { name: 'DEFAULT', symbols: [lexer.has('DEFAULT') ? { type: 'DEFAULT' } : DEFAULT] },
          {
            name: 'REFERENCES',
            symbols: [lexer.has('REFERENCES') ? { type: 'REFERENCES' } : REFERENCES]
          },
          { name: 'DESCRIBE', symbols: [lexer.has('DESCRIBE') ? { type: 'DESCRIBE' } : DESCRIBE] },
          { name: 'SHOW', symbols: [lexer.has('SHOW') ? { type: 'SHOW' } : SHOW] },
          { name: 'TABLES', symbols: [lexer.has('TABLES') ? { type: 'TABLES' } : TABLES] },
          { name: 'JOIN', symbols: [lexer.has('JOIN') ? { type: 'JOIN' } : JOIN] },
          { name: 'ON', symbols: [lexer.has('ON') ? { type: 'ON' } : ON] },
          { name: 'INNER', symbols: [lexer.has('INNER') ? { type: 'INNER' } : INNER] },
          { name: 'LEFT', symbols: [lexer.has('LEFT') ? { type: 'LEFT' } : LEFT] },
          { name: 'RIGHT', symbols: [lexer.has('RIGHT') ? { type: 'RIGHT' } : RIGHT] },
          { name: '_', symbols: [] },
          { name: '_', symbols: [lexer.has('ws') ? { type: 'ws' } : ws, '_'] }
        ],
        ParserStart: 'main'
      };
      {
        module.exports = grammar;
      }
    })();
  })(grammar$1);
  return grammar$1.exports;
}

var grammarExports = requireGrammar();
var grammar = /*@__PURE__*/ getDefaultExportFromCjs(grammarExports);

export { grammar as default };
