import js from "@eslint/js";
import globals from "globals";
export default [
 {ignores:["dist/**","node_modules/**"]},
 {
  files:["js/**/*.js"],
  languageOptions:{ecmaVersion:"latest",sourceType:"module",globals:globals.browser},
  rules:{
   ...js.configs.recommended.rules,
   "no-unused-vars":["error",{args:"none",caughtErrors:"none"}],
   "no-undef":"error"
  }
 }
];
