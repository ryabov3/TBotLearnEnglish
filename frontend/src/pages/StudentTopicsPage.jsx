import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Mic, CheckCircle2, Circle, Clock, Lock, ChevronRight } from "lucide-react";

import { apiFetch, openBotDeepLink } from "../api/client";
import EmptyState from "../components/EmptyState";
import Modal from "../components/Modal";
import ProgressBar from "../components/ProgressBar";

const FORMAT_LABELS = {
  audio: "🎤 Только аудио",
  video: "📹 Только видео",
  any: "🎙 Аудио или видео",
};

const DIFFICULTY_META = {
  easy: { label: "Лёгкое", cls: "badge-diff-easy" },
  medium: { label: "Среднее", cls: "badge-diff-medium" },
  hard: { label: "Сложное", cls: "badge-diff-hard" },
};

function formatDeadline(isoString) {
  if (!isoString) return null;
  const dt = new Date(isoString);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function StudentTopicsPage({ botUsername, notify }) {
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("new");
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);

  useEffect(() => {
    apiFetch("/api/student/topics")
      .then(setData)
      .catch((e) => notify("❌ " + e.message))
      .finally(() => setLoading(false));
  }, [notify]);

  const handleSubmitTask = (task) => {
    if (task.is_expired) {
      notify("🔒 Срок сдачи этого задания истёк");
      return;
    }
    openBotDeepLink(botUsername, `task_${task.id}`, () =>
      notify("Не удалось определить username бота. Перезапустите бота или укажите BOT_USERNAME в .env.")
    );
  };

  if (loading) {
    return (
      <div className="loader-wrap">
        <div className="spinner" />
      </div>
    );
  }

  if (!data || !data.has_group) {
    return (
      <EmptyState
        icon="🏫"
        title="Вы ещё не добавлены в группу"
        subtitle="Попросите учителя добавить ваш @username в класс — после этого здесь появятся темы и задания."
      />
    );
  }

  const lists = {
    new: data.new_topics,
    progress: data.in_progress,
    done: data.completed_topics,
  };
  const current = lists[filter] || [];

  return (
    <>
      <div className="section-header">
        <div className="section-title">📚 Мои темы</div>
        <span className="badge badge-accent">
          {data.class_name} · {data.group_name}
        </span>
      </div>

      <div className="pills">
        <button
          type="button"
          className={`pill ${filter === "new" ? "active" : ""}`}
          onClick={() => setFilter("new")}
        >
          🆕 Новые ({data.new_topics.length})
        </button>
        <button
          type="button"
          className={`pill ${filter === "progress" ? "active" : ""}`}
          onClick={() => setFilter("progress")}
        >
          ⏳ В процессе ({data.in_progress.length})
        </button>
        <button
          type="button"
          className={`pill ${filter === "done" ? "active" : ""}`}
          onClick={() => setFilter("done")}
        >
          ✅ Завершённые ({data.completed_topics.length})
        </button>
      </div>

      {!current.length ? (
        <EmptyState icon="🎉" subtitle="В этом разделе пока пусто" />
      ) : (
        current.map((topic, idx) => {
          const pct = Math.round((topic.completed / Math.max(1, topic.total)) * 100);
          return (
            <motion.div
              key={topic.topic}
              className="card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <div className="card-row">
                <div className="card-title">📂 {topic.topic}</div>
                <span className={`badge ${pct === 100 ? "badge-success" : "badge-accent"}`}>
                  {topic.completed}/{topic.total}
                </span>
              </div>
              <ProgressBar value={pct} />
              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 4 }}>
                {topic.tasks.map((t) => {
                  const diff = DIFFICULTY_META[t.difficulty] || DIFFICULTY_META.easy;
                  const dlText = formatDeadline(t.deadline);
                  const locked = !t.completed && t.is_expired;

                  return (
                    <div
                      key={t.id}
                      className={`sub-item task-clickable ${locked ? "task-expired" : ""}`}
                      onClick={() => setSelectedTask({ ...t, topicName: topic.topic })}
                    >
                      <div className="card-row">
                        <div style={{ display: "flex", gap: 8, alignItems: "flex-start", minWidth: 0 }}>
                          {t.completed ? (
                            <CheckCircle2 size={16} color="#10b981" style={{ marginTop: 2, flexShrink: 0 }} />
                          ) : locked ? (
                            <Lock size={16} color="#ef4444" style={{ marginTop: 2, flexShrink: 0 }} />
                          ) : (
                            <Circle size={16} color="#94a3b8" style={{ marginTop: 2, flexShrink: 0 }} />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: 14, fontWeight: 600, display: "flex", alignItems: "center", gap: 4 }}>
                              <span>{t.title}</span>
                              <ChevronRight size={14} color="#94a3b8" />
                            </div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 5, alignItems: "center" }}>
                              <span className={`badge ${diff.cls}`}>{diff.label}</span>
                              <span className="muted" style={{ fontSize: 12 }}>
                                {FORMAT_LABELS[t.expected_answer] || t.expected_answer}
                              </span>
                              {dlText && (
                                <span className={`badge ${locked ? "badge-danger" : "badge-warning"}`}>
                                  <Clock size={11} /> {locked ? "Истёк" : `До ${dlText}`}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {t.completed ? (
                          <span className="badge badge-success">Сдано</span>
                        ) : locked ? (
                          <span className="badge badge-danger">
                            <Lock size={12} /> Закрыто
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSubmitTask(t);
                            }}
                          >
                            <Mic size={14} /> Сдать
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          );
        })
      )}

      <Modal
        open={Boolean(selectedTask)}
        title={selectedTask ? selectedTask.title : ""}
        onClose={() => setSelectedTask(null)}
      >
        {selectedTask && (() => {
          const diff = DIFFICULTY_META[selectedTask.difficulty] || DIFFICULTY_META.easy;
          const dlText = formatDeadline(selectedTask.deadline);
          const locked = !selectedTask.completed && selectedTask.is_expired;

          return (
            <>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                <span className="badge badge-accent">📂 {selectedTask.topicName}</span>
                <span className={`badge ${diff.cls}`}>{diff.label}</span>
                {dlText && (
                  <span className={`badge ${locked ? "badge-danger" : "badge-warning"}`}>
                    <Clock size={12} /> {locked ? `Срок истёк (${dlText})` : `Дедлайн: ${dlText}`}
                  </span>
                )}
              </div>

              <div className="sub-item" style={{ whiteSpace: "pre-wrap", fontSize: 14, lineHeight: 1.55 }}>
                {selectedTask.description}
              </div>

              <div className="muted" style={{ fontSize: 13 }}>
                Формат ответа: <b>{FORMAT_LABELS[selectedTask.expected_answer] || selectedTask.expected_answer}</b>
              </div>

              {selectedTask.completed ? (
                <button type="button" className="btn btn-success btn-block" disabled>
                  ✅ Задание уже сдано
                </button>
              ) : locked ? (
                <button type="button" className="btn btn-danger btn-block" disabled>
                  <Lock size={15} /> Срок сдачи истёк — выполнение недоступно
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-block"
                  onClick={() => handleSubmitTask(selectedTask)}
                >
                  <Mic size={16} /> Перейти в бот и сдать ответ
                </button>
              )}
            </>
          );
        })()}
      </Modal>
    </>
  );
}
