import React, { useMemo, useState } from 'react';
import { TAX_CONFIG } from '../../config/taxConfig.js';
import {
  parseStrictNonNegative,
  fmtMoney,
  calcLandTax,
  calcHouseTax2,
  calcDeedTax,
  calcStampFee,
} from '../../utils/taxCalculators.js';
import { InputCard, ErrorNotice, ResultBox } from './AbacusShared.jsx';

export function LandTaxSection() {
  const [landMode, setLandMode] = useState('progressive');
  const [landValue, setLandValue] = useState('10000000');
  const [startingUnit, setStartingUnit] = useState('1000000');
  const [landSelfYears, setLandSelfYears] = useState('3');

  const result = useMemo(
    () => calcLandTax({ landMode, landValue, startingUnit, landSelfYears }),
    [landMode, landValue, startingUnit, landSelfYears]
  );

  return (
