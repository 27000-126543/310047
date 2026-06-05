import React from 'react';
import {
  Table, Button, Modal, Form, Input, InputNumber, Select,
  Tag, Space, Card, Row, Col, Tabs, message, Popconfirm, Descriptions,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, SwapOutlined } from '@ant-design/icons';
import { useAppStore } from '../../store/useAppStore';
import type { MetroLine, Station } from '../../types/index';

const LineManage: React.FC = () => {
  const { lines, stations, addLine, updateLine, deleteLine, addStation, updateStation, deleteStation } = useAppStore();

  const [lineModalOpen, setLineModalOpen] = React.useState(false);
  const [editingLine, setEditingLine] = React.useState<MetroLine | null>(null);
  const [lineForm] = Form.useForm();

  const [selectedLineId, setSelectedLineId] = React.useState<string>('');
  const [stationModalOpen, setStationModalOpen] = React.useState(false);
  const [editingStation, setEditingStation] = React.useState<Station | null>(null);
  const [stationForm] = Form.useForm();

  const openLineModal = (line?: MetroLine) => {
    if (line) {
      setEditingLine(line);
      lineForm.setFieldsValue(line);
    } else {
      setEditingLine(null);
      lineForm.resetFields();
    }
    setLineModalOpen(true);
  };

  const handleLineSubmit = () => {
    lineForm.validateFields().then((values) => {
      if (editingLine) {
        updateLine({ ...editingLine, ...values });
        message.success('线路更新成功');
      } else {
        addLine({ id: Date.now().toString(), ...values, depots: [] });
        message.success('线路添加成功');
      }
      setLineModalOpen(false);
      lineForm.resetFields();
      setEditingLine(null);
    });
  };

  const handleDeleteLine = (id: string) => {
    deleteLine(id);
    message.success('线路删除成功');
  };

  const filteredStations = stations.filter((s) => s.lineId === selectedLineId);

  const openStationModal = (station?: Station) => {
    if (station) {
      setEditingStation(station);
      stationForm.setFieldsValue({
        name: station.name,
        platformLength: station.platformLength,
        isTransfer: station.isTransfer,
        transferLines: station.transferLines,
      });
    } else {
      setEditingStation(null);
      stationForm.resetFields();
    }
    setStationModalOpen(true);
  };

  const handleStationSubmit = () => {
    stationForm.validateFields().then((values) => {
      if (editingStation) {
        updateStation({ ...editingStation, ...values });
        message.success('车站更新成功');
      } else {
        const lineStations = stations.filter((s) => s.lineId === selectedLineId);
        addStation({
          id: Date.now().toString(),
          lineId: selectedLineId,
          order: lineStations.length + 1,
          ...values,
        });
        message.success('车站添加成功');
      }
      setStationModalOpen(false);
      stationForm.resetFields();
      setEditingStation(null);
    });
  };

  const handleDeleteStation = (id: string) => {
    deleteStation(id);
    message.success('车站删除成功');
  };

  const lineColumns = [
    { title: '线路编号', dataIndex: 'lineNo', key: 'lineNo' },
    { title: '线路名称', dataIndex: 'name', key: 'name' },
    {
      title: '颜色',
      dataIndex: 'color',
      key: 'color',
      render: (color: string) => (
        <Space>
          <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: '50%', backgroundColor: color }} />
          {color}
        </Space>
      ),
    },
    { title: '线路长度(km)', dataIndex: 'length', key: 'length' },
    { title: '车站数量', dataIndex: 'stationCount', key: 'stationCount' },
    {
      title: '车辆段',
      dataIndex: 'depots',
      key: 'depots',
      render: (depots: string[]) => depots.join('、'),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: MetroLine) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => openLineModal(record)}>编辑</Button>
          <Popconfirm title="确定删除该线路？" onConfirm={() => handleDeleteLine(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const stationColumns = [
    { title: '序号', dataIndex: 'order', key: 'order' },
    { title: '车站名称', dataIndex: 'name', key: 'name' },
    { title: '站台长度(m)', dataIndex: 'platformLength', key: 'platformLength' },
    {
      title: '是否换乘',
      dataIndex: 'isTransfer',
      key: 'isTransfer',
      render: (isTransfer: boolean) => (
        <Tag color={isTransfer ? 'green' : 'default'}>{isTransfer ? '是' : '否'}</Tag>
      ),
    },
    {
      title: '换乘线路',
      dataIndex: 'transferLines',
      key: 'transferLines',
      render: (transferLines: string[]) =>
        transferLines.map((lineId) => {
          const line = lines.find((l) => l.id === lineId);
          return line ? <Tag key={lineId} color={line.color}>{line.name}</Tag> : null;
        }),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: Station) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => openStationModal(record)}>编辑</Button>
          <Popconfirm title="确定删除该车站？" onConfirm={() => handleDeleteStation(record.id)}>
            <Button type="link" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const otherLines = lines.filter((l) => l.id !== selectedLineId);

  const selectedLine = lines.find((l) => l.id === selectedLineId);

  return (
    <Card>
      <Tabs
        defaultActiveKey="line"
        items={[
          {
            key: 'line',
            label: '线路管理',
            children: (
              <>
                <Row justify="end" style={{ marginBottom: 16 }}>
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => openLineModal()}>
                    新增线路
                  </Button>
                </Row>
                <Table rowKey="id" columns={lineColumns} dataSource={lines} pagination={false} />
              </>
            ),
          },
          {
            key: 'station',
            label: '车站管理',
            children: (
              <>
                <Row gutter={16} style={{ marginBottom: 16 }} align="middle">
                  <Col>
                    <Space>
                      <SwapOutlined />
                      <span>选择线路：</span>
                      <Select
                        style={{ width: 200 }}
                        placeholder="请选择线路"
                        value={selectedLineId || undefined}
                        onChange={setSelectedLineId}
                        options={lines.map((l) => ({ label: l.name, value: l.id }))}
                      />
                    </Space>
                  </Col>
                  {selectedLineId && (
                    <Col>
                      <Button type="primary" icon={<PlusOutlined />} onClick={() => openStationModal()}>
                        新增车站
                      </Button>
                    </Col>
                  )}
                </Row>
                {selectedLineId && selectedLine ? (
                  <>
                    <Descriptions size="small" bordered style={{ marginBottom: 16 }}>
                      <Descriptions.Item label="线路名称">{selectedLine.name}</Descriptions.Item>
                      <Descriptions.Item label="线路编号">{selectedLine.lineNo}</Descriptions.Item>
                      <Descriptions.Item label="线路长度">{selectedLine.length} km</Descriptions.Item>
                      <Descriptions.Item label="车站数量">{filteredStations.length}</Descriptions.Item>
                    </Descriptions>
                    <Table rowKey="id" columns={stationColumns} dataSource={filteredStations} pagination={false} />
                  </>
                ) : (
                  <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                    请先选择一条线路
                  </div>
                )}
              </>
            ),
          },
        ]}
      />

      <Modal
        title={editingLine ? '编辑线路' : '新增线路'}
        open={lineModalOpen}
        onOk={handleLineSubmit}
        onCancel={() => {
          setLineModalOpen(false);
          lineForm.resetFields();
          setEditingLine(null);
        }}
        destroyOnClose
      >
        <Form form={lineForm} layout="vertical">
          <Form.Item name="lineNo" label="线路编号" rules={[{ required: true, message: '请输入线路编号' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="name" label="线路名称" rules={[{ required: true, message: '请输入线路名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="color" label="颜色" rules={[{ required: true, message: '请选择颜色' }]}>
            <Input type="color" />
          </Form.Item>
          <Form.Item name="length" label="线路长度(km)" rules={[{ required: true, message: '请输入线路长度' }]}>
            <InputNumber min={0} step={0.1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="stationCount" label="车站数量" rules={[{ required: true, message: '请输入车站数量' }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={editingStation ? '编辑车站' : '新增车站'}
        open={stationModalOpen}
        onOk={handleStationSubmit}
        onCancel={() => {
          setStationModalOpen(false);
          stationForm.resetFields();
          setEditingStation(null);
        }}
        destroyOnClose
      >
        <Form form={stationForm} layout="vertical">
          <Form.Item name="name" label="车站名称" rules={[{ required: true, message: '请输入车站名称' }]}>
            <Input />
          </Form.Item>
          <Form.Item name="platformLength" label="站台长度(m)" rules={[{ required: true, message: '请输入站台长度' }]}>
            <InputNumber min={0} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="isTransfer" label="是否换乘" valuePropName="checked">
            <input type="checkbox" style={{ width: 18, height: 18, cursor: 'pointer' }} />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prev, cur) => prev.isTransfer !== cur.isTransfer}>
            {({ getFieldValue }) =>
              getFieldValue('isTransfer') ? (
                <Form.Item name="transferLines" label="换乘线路">
                  <Select
                    mode="multiple"
                    placeholder="请选择换乘线路"
                    options={otherLines.map((l) => ({ label: l.name, value: l.id }))}
                  />
                </Form.Item>
              ) : null
            }
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export default LineManage;
