import { completedKeys, getCompatibleAllSelected, getTreeKeys, hasSelectedKey } from '../utils';

const getIndeterminate = (record: any, flatDataSource: any, selected: any[], primaryKey = '') => {
  if (selected?.includes(record[primaryKey])) {
    return undefined;
  }
  const wholeRecord = flatDataSource.find((item) => item[primaryKey] === record[primaryKey]);
  return hasSelectedKey(wholeRecord.children, selected, primaryKey) || undefined;
};

interface ICheckSlackly {
  (
    currentSelected: any[],
    selected: any[],
    flatDataSource: any[],
    flatFilteredDataSource: any[],
    primaryKey?: string,
    checkStrictly?: boolean,
  ): { selectedRowKeys: any[] };
}

const useCheckSlackly: ICheckSlackly = (
  currentSelected,
  selected,
  flatDataSource,
  flatFilteredDataSource,
  primaryKey = '',
  checkStrictly,
) => {
  let isSelected = currentSelected.length > selected.length;

  const currentKey = [...currentSelected, ...selected].find(
    (key) => !(currentSelected.includes(key) && selected.includes(key)),
  );
  const currentRecord = flatFilteredDataSource.find((item) => item[primaryKey] === currentKey);
  const currentTreeKeys = getTreeKeys(currentRecord.children, primaryKey);

  if (getCompatibleAllSelected(selected, currentRecord.children, currentTreeKeys, checkStrictly, primaryKey)) {
    isSelected = false;
  }

  let newSelected: any[] = [];
  if (isSelected) {
    newSelected = [...new Set([...selected, currentKey, ...currentTreeKeys])];
  } else {
    newSelected = selected.filter((key) => ![currentKey, ...currentTreeKeys].includes(key));
  }

  newSelected = completedKeys(flatDataSource, newSelected, primaryKey);

  return { selectedRowKeys: newSelected };
};

export { useCheckSlackly, getIndeterminate };
