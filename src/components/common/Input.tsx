import React, { useId } from 'react';

type InputProps = { label?: string } & (
  | ({ as?: 'input' } & React.InputHTMLAttributes<HTMLInputElement>)
  | ({ as: 'select' } & React.SelectHTMLAttributes<HTMLSelectElement>)
  | ({ as: 'textarea' } & React.TextareaHTMLAttributes<HTMLTextAreaElement>)
);

export const Input: React.FC<InputProps> = (props) => {
  const generatedId = useId();
  const id = props.id || generatedId;
  let control: React.ReactNode;

  if (props.as === 'select') {
    const { as: _as, label: _label, className = '', ...rest } = props;
    control = <select {...rest} id={id} className={`input ${className}`} />;
  } else if (props.as === 'textarea') {
    const { as: _as, label: _label, className = '', ...rest } = props;
    control = <textarea {...rest} id={id} className={`input ${className}`} />;
  } else {
    const { as: _as, label: _label, className = '', ...rest } = props;
    control = <input {...rest} id={id} className={`input ${className}`} />;
  }

  return <div>{props.label && <label htmlFor={id} className="form-label">{props.label}</label>}{control}</div>;
};

export default Input;
