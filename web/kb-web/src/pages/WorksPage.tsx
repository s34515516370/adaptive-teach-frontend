import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Empty, Input, List, Select, Space, Tag, Typography } from 'antd';
import { PageHeader, RelativeTime, SectionCard, useSkillWorks, useSkills, type SkillWork } from '@edu-kb/shared';
import SkillWorkbench from '../components/skills/SkillWorkbench';

/**
 * WorksPage (ADR-1025): the long-lived home of every generated result. Picking
 * a work opens the same workbench the skill drawer uses, so a teacher can browse
 * versions, continue the conversation and download any version.
 */
export default function WorksPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const worksQuery = useSkillWorks({ limit: 60 });
  const skillsQuery = useSkills();
  const [keyword, setKeyword] = useState('');
  const [skillID, setSkillID] = useState('');
  const skills = skillsQuery.data?.skills ?? [];
  const works = worksQuery.data?.works ?? [];
  const selected = works.find((work) => work.id === id) ?? works[0];
  const skillName = (work: SkillWork) => skills.find((skill) => skill.id === work.skill_id)?.name ?? work.skill_id;

  const filtered = useMemo(() => {
    const term = keyword.trim().toLowerCase();
    return works.filter((work) => {
      if (skillID && work.skill_id !== skillID) return false;
      if (!term) return true;
      return work.title.toLowerCase().includes(term) || skillName(work).toLowerCase().includes(term);
    });
  }, [works, keyword, skillID, skills]);

  return (
    <div>
      <PageHeader title="作品工作台" subtitle="生成后可浏览、对话改稿、切换版本，而不是下载后结束" />
      <div className="works-layout">
        <SectionCard
          title={`作品（${filtered.length}）`}
          extra={<Typography.Text type="secondary">按最近更新排序</Typography.Text>}
        >
          <Space direction="vertical" size={8} style={{ width: '100%' }}>
            <Input.Search allowClear placeholder="搜索作品或技能" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
            <Select
              allowClear
              placeholder="全部技能"
              style={{ width: '100%' }}
              value={skillID || undefined}
              onChange={(value) => setSkillID(value ?? '')}
              options={skills.map((skill) => ({ value: skill.id, label: skill.name }))}
            />
          </Space>
          <List
            size="small"
            style={{ marginTop: 10 }}
            dataSource={filtered}
            locale={{ emptyText: <Empty description="还没有作品，去教学能力生成第一份结果" /> }}
            renderItem={(work) => (
              <List.Item
                className={work.id === selected?.id ? 'works-item is-active' : 'works-item'}
                onClick={() => navigate(`/works/${work.id}`)}
              >
                <List.Item.Meta
                  title={work.title || skillName(work)}
                  description={
                    <Space size={6} wrap>
                      <Tag>{skillName(work)}</Tag>
                      <Typography.Text type="secondary">v{work.version_seq}</Typography.Text>
                      <RelativeTime value={work.updated_at} />
                    </Space>
                  }
                  avatar={<Tag color={work.latest_status === 'succeeded' ? 'green' : work.latest_status === 'failed' ? 'red' : 'blue'}>
                    {work.latest_status === 'failed' ? '失败' : work.latest_status === 'running' ? '生成中' : '可编辑'}
                  </Tag>}
                />
              </List.Item>
            )}
          />
        </SectionCard>
        <div className="works-detail">
          {selected ? (
            <SkillWorkbench key={selected.id} workId={selected.id} />
          ) : (
            <Empty description="选择一个作品开始浏览与修改" />
          )}
        </div>
      </div>
    </div>
  );
}
