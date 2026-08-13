import React from 'react';

import { Checkbox } from 'antd';

import { completedKeys, getCompatibleAllSelected } from '../utils';

const newCheckbox =
  (selected, flatDataSource, flatFilteredDataSource, primaryKey, disabled, readOnly, checkStrictly, onChange) => () => {
    const checked = Boolean(
      selected?.length && selected?.length === flatDataSource.filter((item) => !item.disabled).length,
    );
    const indeterminate = Boolean(selected?.length && !checked);

    const onInnerChange = (e) => {
      if (!readOnly) {
        let isSelected = e.target.checked;
        const usableKeys = flatFilteredDataSource.filter((item) => !item.disabled).map((item) => item?.[primaryKey]);
        if (getCompatibleAllSelected(selected, flatFilteredDataSource, usableKeys, checkStrictly, primaryKey)) {
          isSelected = false;
        }

        let newSelected: any[] = [];
        if (isSelected) {
          newSelected = [...new Set([...selected, ...usableKeys])];
        } else {
          newSelected = selected.filter((key) => !usableKeys.includes(key));
        }
        newSelected = completedKeys(flatDataSource, newSelected, primaryKey);
        onChange?.(newSelected);
      }
    };

    return (
      <Checkbox
        key="titleAddons"
        disabled={disabled}
        checked={checked}
        indeterminate={indeterminate}
        onChange={onInnerChange}
      />
    );
  };

const useTitleAddon = (
  selected: any[],
  flatDataSource: any[],
  flatFilteredDataSource: any[],
  primaryKey: string | undefined,
  mode: string | undefined,
  disabled: boolean,
  readOnly: boolean,
  checkStrictly: boolean | undefined,
  onChange: (selectedRowKeys: any[], record: any[]) => any,
) => {
  if (mode === 'single') {
    return {};
  }
  return {
    columnTitle: newCheckbox(
      selected,
      flatDataSource,
      flatFilteredDataSource,
      primaryKey,
      disabled,
      readOnly,
      checkStrictly,
      onChange,
    ),
  };
};

export { useTitleAddon };
