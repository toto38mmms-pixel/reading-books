require "rails_helper"

RSpec.describe "GET /api/health", type: :request do
  it "データベースに接続できれば 200 を返す" do
    get "/api/health"

    expect(response).to have_http_status(:ok)
    expect(response.parsed_body).to eq("status" => "ok", "database" => "ok")
  end

  it "データベースに接続できなければ 503 を返す" do
    allow(ActiveRecord::Base).to receive(:connection).and_raise(ActiveRecord::ConnectionNotEstablished)

    get "/api/health"

    expect(response).to have_http_status(:service_unavailable)
    expect(response.parsed_body).to eq("status" => "error", "database" => "error")
  end
end
