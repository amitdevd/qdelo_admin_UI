import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { AppModal, Button, CellAction, ConfirmModal, DataTable, ErrorText, Input, Page, PageHeader, Row, SearchInput, SuccessModal, type Column } from '@/components/ui';
import { useStore, type DrugType } from '@/context/store';
import { colors } from '@/theme';

/** Pages 374–376 — Pharmacy drug type management. Drug types feed the pharmacy store filters and forms. */
export default function DrugTypes() {
  const { drugTypes, saveDrugType, deleteDrugType, vendors, updateVendor } = useStore();
  // Keep pharmacy drug preferences in step when a type is renamed or deleted.
  const remap = (from: string, to: string | null) =>
    vendors.filter((v) => v.kind === 'pharmacy' && v.diet.includes(from)).forEach((v) => updateVendor(v.id, (x) => ({ ...x, diet: to ? x.diet.map((d) => (d === from ? to : d)) : x.diet.filter((d) => d !== from) })));
  const [q, setQ] = useState('');
  const [edit, setEdit] = useState<DrugType | null>(null);
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [del, setDel] = useState<DrugType | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const used = (n: string) => vendors.filter((v) => v.kind === 'pharmacy' && v.diet.includes(n)).length;
  const rows = drugTypes.filter((d) => !q.trim() || d.name.toLowerCase().includes(q.trim().toLowerCase()));

  const open = (d: DrugType) => {
    setEdit(d);
    setName(d.name);
    setErr(null);
  };

  const cols: Column<DrugType>[] = [
    { key: 'name', title: 'Drug type name', width: 260, sortable: true, render: (d) => <Text style={{ fontWeight: '700', color: colors.text }}>{d.name}</Text> },
    { key: 'used', title: 'Pharmacies using it', width: 160, value: (d) => used(d.name) },
    {
      key: 'actions', title: 'Action', width: 110,
      render: (d) => (
        <Row gap={4}>
          <CellAction icon="create-outline" a11y={`Edit ${d.name}`} onPress={() => open(d)} />
          <CellAction icon="trash-outline" a11y={`Delete ${d.name}`} color={colors.danger} onPress={() => setDel(d)} />
        </Row>
      ),
    },
  ];

  const save = () => {
    const n = name.trim();
    if (!n) return setErr('Enter the drug type name');
    if (drugTypes.some((d) => d.name.toLowerCase() === n.toLowerCase() && d.id !== edit!.id)) return setErr('This drug type already exists');
    if (edit!.id && edit!.name !== n) remap(edit!.name, n);
    saveDrugType({ id: edit!.id || `d${Date.now()}`, name: n });
    setToast(edit!.id ? 'Changes saved' : 'Drug type added');
    setEdit(null);
  };

  return (
    <Page>
      <PageHeader title="Pharmacy drug type Management" subtitle={`${drugTypes.length} drug types`} actions={<Button title="Add new" icon="add" onPress={() => open({ id: '', name: '' })} />} />
      <Row wrap>
        <SearchInput value={q} onChange={setQ} placeholder="Search drug type" />
      </Row>
      <DataTable columns={cols} data={rows} emptyText="No drug types" />

      <AppModal visible={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit' : 'Add new'} width={420}>
        <View style={{ gap: 12 }}>
          <Input label="Drug type name" placeholder="Eg. Ayurvedic" value={name} onChangeText={setName} onSubmitEditing={save} />
          <ErrorText>{err}</ErrorText>
          <Button title={edit?.id ? 'Save Changes' : 'Add'} style={{ alignSelf: 'center', minWidth: 160 }} onPress={save} />
        </View>
      </AppModal>
      <ConfirmModal
        visible={!!del}
        title="Delete drug type"
        message={del && used(del.name) ? `${del.name} is used by ${used(del.name)} pharmacies. It will be removed from their drug preferences.` : `Delete ${del?.name}?`}
        confirmText="Delete"
        danger
        onClose={() => setDel(null)}
        onConfirm={() => {
          remap(del!.name, null);
          deleteDrugType(del!.id);
          setToast(`${del!.name} deleted`);
          setDel(null);
        }}
      />
      <SuccessModal message={toast} onClose={() => setToast(null)} />
    </Page>
  );
}
