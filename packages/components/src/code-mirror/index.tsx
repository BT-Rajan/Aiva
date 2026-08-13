import React from 'react';
import { connect, mapReadPretty } from '@aiva/schema';

import Editor, { loader, type Monaco } from '@monaco-editor/react';

loader.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.52.0/min/vs' } });

const handleBeforeMount = (monaco: Monaco) => {
  monaco.languages.typescript.javascriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ESNext,
    module: monaco.languages.typescript.ModuleKind.ESNext,
    jsx: monaco.languages.typescript.JsxEmit.React,
    allowJs: true,
    allowNonTsExtensions: true,
  });

  monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ESNext,
    module: monaco.languages.typescript.ModuleKind.ESNext,
    jsx: monaco.languages.typescript.JsxEmit.React,
    allowNonTsExtensions: true,
  });

  monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: true,
    noSyntaxValidation: false,
  });
};

export const CodeMirror = connect(
  ({ value, onChange, ...otherProps }) => {
    return (
      <Editor
        beforeMount={handleBeforeMount}
        options={{ readOnly: !!otherProps.disabled }}
        value={value}
        height="300px"
        defaultLanguage="javascript"
        onChange={onChange}
        {...otherProps}
      />
    );
  },
  mapReadPretty(({ value, onChange, ...otherProps }) => {
    if (value == null) {
      return null;
    }
    return (
      <Editor
        beforeMount={handleBeforeMount}
        options={{ readOnly: true }}
        value={value}
        height="300px"
        defaultLanguage="javascript"
        onChange={onChange}
        {...otherProps}
      />
    );
  }),
);

export const CodeEditor = CodeMirror;
