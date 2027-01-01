class CreateBooks < ActiveRecord::Migration[8.1]
  def change
    create_table :books do |t|
      t.string :title, null: false
      t.string :authors
      t.string :publisher
      t.string :published_on, limit: 20
      t.string :isbn13, limit: 13
      t.integer :page_count
      t.string :cover_url, limit: 1000
      t.string :status, limit: 20, null: false, default: "tsundoku"
      t.boolean :disposed, null: false, default: false
      t.integer :purchase_price
      t.date :purchased_on
      t.integer :current_page
      t.integer :rating
      t.text :review
      t.date :started_on
      t.date :finished_on
      t.timestamps
    end
    add_index :books, :isbn13, unique: true
  end
end
