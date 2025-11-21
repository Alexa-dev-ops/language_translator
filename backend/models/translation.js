import { DataTypes } from "sequelize";

export default (sequelize) => {
  const Translation = sequelize.define("Translation", {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    sourceText: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    translatedText: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    sourceLang: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    targetLang: {
      type: DataTypes.STRING,
      allowNull: false,
    },
  });

  return Translation;
};
