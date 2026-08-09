import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { customersApi } from '../../api/customers';
import { Customer } from '../../types';
import { CustomerForm } from './CustomerForm';

export function CustomerCreatePage() {
  return <CustomerForm mode="create" />;
}

export function CustomerEditPage() {
  const { id } = useParams<{ id: string }>();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    customersApi.get(id!).then((res) => {
      setCustomer(res.data.data);
    }).finally(() => setLoading(false));
  }, [id]);

  if (loading) return <div className="card p-6 animate-pulse h-48" />;
  if (!customer) return <div className="text-slate-400 text-center mt-20">Customer not found.</div>;

  return <CustomerForm mode="edit" initialData={customer} />;
}
