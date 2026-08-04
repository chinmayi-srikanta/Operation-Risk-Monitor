function StatCard({ title, value }) {
  return (
    <div className="card p-6">

      <p className="secondary-text">
        {title}
      </p>

      <h2 className="text-4xl font-bold mt-2">
        {value}
      </h2>

    </div>
  );
}

export default StatCard;