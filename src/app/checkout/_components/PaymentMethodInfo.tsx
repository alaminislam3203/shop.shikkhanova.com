'use client';

import { useLanguage } from '@/context/LanguageContext';
import styled from 'styled-components';

const Input = styled.input`
  border: 1.5px solid #d1d5db;
  outline: none;
  border-radius: 5px;
  padding: 8px 6px;
  flex: 1;
  width: 100%;
  &:focus {
    border: 1.5px solid #000000;
  }
`;

interface PaymentMethodInfoProps {
  method: string;
  number: string;
  send_money_cost: string;
}

const PaymentMethodInfo: React.FC<PaymentMethodInfoProps> = ({
  method,
  number,
  send_money_cost,
}) => {
  const { dict } = useLanguage();
  const pm = dict?.paymentMethod;

  const instruction = (pm?.instruction ?? '')
    .replace(/\{\{method\}\}/g, method)
    .replace(/\{\{cost\}\}/g, send_money_cost);
  const personalNumber = (pm?.personalNumber ?? `${method} Personal Number:`).replace(/\{\{method\}\}/g, method);
  const numberLabel = (pm?.numberLabel ?? `${method} Number:`).replace(/\{\{method\}\}/g, method);
  const transactionLabel = (pm?.transactionLabel ?? `${method} Transaction ID:`).replace(/\{\{method\}\}/g, method);

  return (
    <div className="text-gray-700 flex flex-col gap-2">
      <p>{instruction}</p>
      <p>
        {personalNumber} <strong>{number}</strong>
      </p>
      <div className="flex flex-col gap-3">
        <div className="flex min-[500px]:flex-row flex-col gap-1 min-[500px]:items-center justify-between">
          <label className="flex-1">{numberLabel}</label>
          <Input
            type="text"
            placeholder="017XXXXXXXX"
            className="placeholder:text-gray-500"
          />
        </div>
        <div className="flex min-[500px]:flex-row flex-col gap-1 min-[500px]:items-center justify-between">
          <label htmlFor="" className="flex-1">
            {transactionLabel}
          </label>
          <Input
            type="text"
            placeholder="8N7A6D5EE7M"
            className="placeholder:text-gray-500"
          />
        </div>
      </div>
    </div>
  );
};

export default PaymentMethodInfo;

