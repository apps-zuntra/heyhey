import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export const Input: React.FC<InputProps> = ({ label, className = '', ...rest }) => {
  return (
    <div>
      {label && <label className="form-label">{label}</label>}
      <input className={`input ${className}`} {...rest} />
    </div>
  );
};

export default Input;
