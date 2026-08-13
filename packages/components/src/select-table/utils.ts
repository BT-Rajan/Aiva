import { isArr, isFn } from '@aiva/schema';

import { getFlatOptions } from './hooks/useFlatOptions';

const getTreeKeys = (tree: any[], primaryKey = '') =>
  isArr(tree)
    ? tree.reduce((prev, current) => {
        if (current?.disabled) {
          return prev;
        }
        return [...prev, current[primaryKey], ...getTreeKeys(current?.children, primaryKey)];
      }, [])
    : [];

const hasSelectedKey = (tree: any[], selected: any[], primaryKey: string) => {
  const keys = getTreeKeys(tree, primaryKey);
  const mergedKeys = [...keys, ...selected];
  const validKeys = [...new Set(mergedKeys)];
  return validKeys.length !== mergedKeys.length;
};

const isAllSelected = (list: any[], selected: any[], primaryKey = '') => {
  const validList = list.filter((item) => !item?.disabled);
  const selectedList = validList.filter((item) => selected?.includes(item[primaryKey]));
  return selectedList.length === validList.length;
};

const completedKeys = (flatDataSource: any[] = [], selected: any[], primaryKey = '') => {
  let allSelectedKeys = [...selected];
  flatDataSource.forEach((item) => {
    if (item.children?.length) {
      allSelectedKeys = completedKeys(item.children, allSelectedKeys, primaryKey);
      if (isAllSelected(item.children, allSelectedKeys, primaryKey)) {
        if (!item?.disabled) {
          allSelectedKeys = [...new Set([...allSelectedKeys, item[primaryKey]])];
        }
      } else {
        allSelectedKeys = allSelectedKeys.filter((key) => key !== item[primaryKey]);
      }
    }
  });
  return allSelectedKeys;
};

const getSelectedPath = (tree: any[] = [], selected: string[], primaryKey: string | number) => {
  const pathData: any[] = [];

  tree.forEach((item) => {
    const validChildren = getSelectedPath(item.children, selected, primaryKey);
    if (validChildren.length || selected?.includes(item[primaryKey])) {
      pathData.push({
        ...item,
        ...(validChildren.length ? { children: validChildren } : {}),
      });
    }
  });

  return pathData;
};

const deleteTreeItem = (tree: any[], key: string) =>
  tree.map((item) => {
    const validItem = { ...item };
    delete validItem[key];
    if (validItem.children?.length) {
      validItem.children = deleteTreeItem(validItem.children, key);
    }
    return validItem;
  });

const getOutputData = (
  keys: any[], // selected
  options: any[],
  dataSource: any[] | undefined,
  primaryKey = '',
  originalValueType = '',
  originalOptionAsValue = false,
  mode = '',
  checkStrictly: boolean | undefined,
) => {
  const valueType = checkStrictly !== false ? 'all' : originalValueType;
  const optionAsValue = valueType === 'path' ? false : originalOptionAsValue;
  let outputValue: any[] = [];
  let outputOptions: any[] = [];

  if (valueType === 'parent') {
    let childrenKeys: any[] = [];
    options.forEach((option: { children: any[] }) => {
      childrenKeys = [...childrenKeys, ...getTreeKeys(option.children, primaryKey)];
    });
    outputValue = keys.filter((key: any) => !childrenKeys.includes(key));
    outputOptions = options.filter((options: { [x: string]: any }) => outputValue.includes(options[primaryKey]));
  } else if (valueType === 'child') {
    outputValue = [...keys];
    outputOptions = [...options];
    outputOptions.forEach((option) => {
      if (hasSelectedKey(option.children, keys, primaryKey)) {
        outputValue = outputValue.filter((key) => key !== option[primaryKey]);
        outputOptions = outputOptions.filter((options) => options[primaryKey] !== option[primaryKey]);
      }
    });
  } else if (valueType === 'path') {
    outputValue = getSelectedPath(dataSource, keys, primaryKey);
    outputOptions = [...options];
  } else {
    // valueType === 'all'
    outputValue = [...keys];
    outputOptions = [...options];
  }

  outputOptions = deleteTreeItem(outputOptions, '__formily_key__');
  outputValue = optionAsValue && valueType !== 'path' ? outputOptions : outputValue;
  if (mode === 'single') {
    outputValue = outputValue[0];
    outputOptions = outputOptions[0];
  }

  return { outputValue, outputOptions };
};

const getUISelected = (
  value: any,
  flatDataSource: any[] | undefined,
  primaryKey: string | undefined,
  originalValueType: string | undefined,
  originalOptionAsValue: boolean | undefined,
  mode: string | undefined,
  checkStrictly: boolean | undefined,
  rowKey: string | ((record: any) => string) | undefined,
): string[] => {
  const valueType = checkStrictly !== false ? 'all' : originalValueType;
  const optionAsValue = valueType === 'path' ? false : originalOptionAsValue;

  let keys = mode === 'single' ? [value] : isArr(value) ? value : [];
  keys =
    optionAsValue && valueType !== 'path'
      ? keys.map((record: any) => (isFn(rowKey) ? rowKey(record) : record?.[primaryKey || '']))
      : keys;

  let newKeys: any[] = [];
  if (valueType === 'parent') {
    const options = flatDataSource?.filter((item: { [x: string]: any }) => keys.includes(item[primaryKey || '']));
    let childrenKeys: any[] = [];
    options?.forEach((option: { children: any[] }) => {
      childrenKeys = [...childrenKeys, ...getTreeKeys(option.children, primaryKey)];
    });
    newKeys = [...new Set([...keys, ...childrenKeys])];
  } else if (valueType === 'child') {
    newKeys = completedKeys(flatDataSource, keys, primaryKey);
  } else if (valueType === 'path') {
    const pathKeys = getFlatOptions(keys).map((item) => item[primaryKey || '']);
    newKeys = completedKeys(flatDataSource, pathKeys, primaryKey);
  } else {
    // valueType === 'all'
    newKeys = [...keys];
  }

  return newKeys;
};

const getCompatibleAllSelected = (
  selected: any[],
  dataSource: any[] | undefined,
  usableKeys: string | any[],
  checkStrictly: boolean | undefined,
  primaryKey: string,
) => {
  if (!usableKeys.length) {
    return false;
  }
  const currentSelected = selected.filter((item: any) => usableKeys.includes(item));
  const validSelected =
    checkStrictly !== false
      ? currentSelected
      : completedKeys(dataSource, currentSelected, primaryKey);
  return validSelected.length === usableKeys.length;
};

export {
  hasSelectedKey,
  getTreeKeys,
  deleteTreeItem,
  isAllSelected,
  getUISelected,
  getOutputData,
  completedKeys,
  getCompatibleAllSelected,
};
