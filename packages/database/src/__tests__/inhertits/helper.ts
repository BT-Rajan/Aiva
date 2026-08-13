import AivaGlobal from '@aiva/globals';

const pgOnly = () => (AivaGlobal.settings.database.dialect === 'postgres' ? describe : describe.skip);

export default pgOnly;
